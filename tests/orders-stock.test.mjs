import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function ensureLocalEnvLoaded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

ensureLocalEnvLoaded();

test("Transactional order payment decrements stock once, rolls back insufficient stock, and preserves snapshots", async () => {
  const { query, withTransaction } = await import("../lib/db.js");

  const runSuffix = Date.now().toString(36);
  const catA = `test-cat-a-${runSuffix}`;
  const catB = `test-cat-b-${runSuffix}`;
  const optA = `test-opt-a-${runSuffix}`;
  const optB = `test-opt-b-${runSuffix}`;
  const prodId = `test-prod-${runSuffix}`;
  const varId = `test-var-${runSuffix}`;
  const orderOkId = `test-ord-ok-${runSuffix}`;
  const orderFailId = `test-ord-fail-${runSuffix}`;

  try {
    // 1. Seed isolated categories/options/product/variant
    await query(
      `INSERT INTO categories (id, name, active) VALUES ($1, $2, TRUE), ($3, $4, TRUE)`,
      [catA, "Test Category A", catB, "Test Category B"]
    );
    await query(
      `INSERT INTO category_options (id, category_id, name, active, is_visible)
       VALUES ($1, $2, $3, TRUE, TRUE), ($4, $5, $6, TRUE, TRUE)`,
      [optA, catA, "Test Option A", optB, catB, "Test Option B"]
    );

    // 2. Enforce composite FK rejecting cross-category option assignment
    await assert.rejects(
      query(
        `INSERT INTO products (id, name, category_id, option_id, category_name_snapshot, option_name_snapshot, is_visible)
         VALUES ($1, 'Invalid Cross Category', $2, $3, 'Test Category A', 'Test Option B', TRUE)`,
        [`test-bad-prod-${runSuffix}`, catA, optB]
      ),
      (err) => err.code === "23503"
    );

    await query(
      `INSERT INTO products (id, name, category_id, option_id, category_name_snapshot, option_name_snapshot, is_visible)
       VALUES ($1, 'Test Sparkling Drink', $2, $3, 'Test Category A', 'Test Option A', TRUE)`,
      [prodId, catA, optA]
    );
    await query(
      `INSERT INTO product_variants (id, product_id, volume, pack_size, price, stock, sort_order)
       VALUES ($1, $2, '50cl', '12', 4500, 5, 0)`,
      [varId, prodId]
    );

    // 3. Create two test orders (qty 3 passes, qty 4 fails against remaining stock 2)
    await query(
      `INSERT INTO store_orders (id, order_code, total, ordered_at, location, delivery_time, payment_method)
       VALUES ($1, $2, 13500, NOW(), 'Lagos', 'Today', 'Card'),
              ($3, $4, 18000, NOW(), 'Lagos', 'Today', 'Card')`,
      [orderOkId, `ORD-${runSuffix}-1`, orderFailId, `ORD-${runSuffix}-2`]
    );
    await query(
      `INSERT INTO store_order_items
        (order_id, product_id, variant_id, cart_item_id, product_name, volume, pack_size, unit_price, qty)
       VALUES ($1, $2, $3, 'test-cart-1', 'Test Sparkling Drink', '50cl', '12', 4500, 3),
              ($4, $2, $3, 'test-cart-2', 'Test Sparkling Drink', '50cl', '12', 4500, 4)`,
      [orderOkId, prodId, varId, orderFailId]
    );

    // 4. Helper mirroring atomic stock deduction with FOR UPDATE and inventory_updated guard
    async function markOrderPaid(orderId) {
      return withTransaction(async (client) => {
        const ordRes = await client.query(
          "SELECT * FROM store_orders WHERE id = $1 FOR UPDATE",
          [orderId]
        );
        const ord = ordRes.rows[0];
        if (!ord.payment_status && !ord.inventory_updated) {
          const itemsRes = await client.query(
            "SELECT * FROM store_order_items WHERE order_id = $1",
            [orderId]
          );
          for (const item of itemsRes.rows) {
            const vRes = await client.query(
              "SELECT stock FROM product_variants WHERE id = $1 FOR UPDATE",
              [item.variant_id]
            );
            if (vRes.rows[0].stock < item.qty) {
              throw new Error("Insufficient stock");
            }
            await client.query(
              "UPDATE product_variants SET stock = stock - $2 WHERE id = $1",
              [item.variant_id, item.qty]
            );
          }
        }
        await client.query(
          `UPDATE store_orders
           SET payment_status = TRUE, inventory_updated = TRUE
           WHERE id = $1`,
          [orderId]
        );
      });
    }

    // First transition to paid: stock goes 5 -> 2
    await markOrderPaid(orderOkId);
    let varRow = await query("SELECT stock FROM product_variants WHERE id = $1", [varId]);
    assert.equal(varRow.rows[0].stock, 2);

    // Simulate unpaid -> paid again: inventory_updated = TRUE prevents double deduction (remains 2)
    await query("UPDATE store_orders SET payment_status = FALSE WHERE id = $1", [orderOkId]);
    await markOrderPaid(orderOkId);
    varRow = await query("SELECT stock FROM product_variants WHERE id = $1", [varId]);
    assert.equal(varRow.rows[0].stock, 2);

    // Insufficient stock must roll back cleanly (stock remains 2, payment_status stays FALSE)
    await assert.rejects(() => markOrderPaid(orderFailId), /Insufficient stock/);
    varRow = await query("SELECT stock FROM product_variants WHERE id = $1", [varId]);
    assert.equal(varRow.rows[0].stock, 2);
    const failOrderRow = await query(
      "SELECT payment_status, inventory_updated FROM store_orders WHERE id = $1",
      [orderFailId]
    );
    assert.equal(failOrderRow.rows[0].payment_status, false);
    assert.equal(failOrderRow.rows[0].inventory_updated, false);

    // 5. Deleting product preserves historical order item snapshots (product_id/variant_id -> NULL)
    await query("DELETE FROM products WHERE id = $1", [prodId]);
    const snapRes = await query(
      `SELECT product_id, variant_id, product_name, volume, pack_size, unit_price, qty
       FROM store_order_items WHERE order_id = $1`,
      [orderOkId]
    );
    assert.equal(snapRes.rows.length, 1);
    assert.equal(snapRes.rows[0].product_id, null);
    assert.equal(snapRes.rows[0].variant_id, null);
    assert.equal(snapRes.rows[0].product_name, "Test Sparkling Drink");
    assert.equal(Number(snapRes.rows[0].unit_price), 4500);
    assert.equal(snapRes.rows[0].qty, 3);
  } finally {
    await query("DELETE FROM store_orders WHERE id = ANY($1)", [
      [orderOkId, orderFailId],
    ]);
    await query("DELETE FROM products WHERE id = $1", [prodId]);
    await query("DELETE FROM categories WHERE id = ANY($1)", [[catA, catB]]);
  }
});

test.after(async () => {
  const { getPool } = await import("../lib/db.js");
  await getPool().end();
});
