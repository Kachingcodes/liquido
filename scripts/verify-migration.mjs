import fs from "node:fs";
import { getPool, query } from "../lib/db.js";
import { getLatestBackupPath, loadLocalEnv } from "./_shared.mjs";

async function main() {
  loadLocalEnv();

  const backupPath = getLatestBackupPath();
  if (!backupPath) {
    throw new Error("No Firestore backup found. Run backup-firestore.mjs first.");
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const col = backup.collections;

  const expectedOrderItems = (col.storesorders || []).reduce(
    (sum, o) => sum + (Array.isArray(o.items) ? o.items.length : 0),
    0
  );
  const expectedVariants = (col.products || []).reduce((sum, p) => {
    const len = Array.isArray(p.variants) ? p.variants.length : 0;
    if (len > 0) return sum + len;
    return sum + (p.price !== undefined || p.volume !== undefined ? 1 : 0);
  }, 0);

  const checks = [
    { table: "categories", expected: (col.categories || []).length },
    { table: "category_options", expected: (col.categoryOptions || []).length },
    { table: "products", expected: (col.products || []).length },
    { table: "product_variants", expected: expectedVariants },
    { table: "delivery_fees", expected: (col.deliveryFees || []).length },
    { table: "store_orders", expected: (col.storesorders || []).length },
    { table: "store_order_items", expected: expectedOrderItems },
    { table: "bulk_orders", expected: (col.bulkOrders || []).length },
    { table: "inquiries", expected: (col.Inquiries || []).length },
    { table: "testimonials", expected: (col.testimonials || []).length },
    { table: "faqs", expected: (col.faqs || []).length },
    { table: "site_config", expected: Object.keys(col.store_info || {}).length },
    { table: "trusted_adverts", expected: (col.trusted_adverts || []).length },
  ];

  const report = [];
  let mismatchCount = 0;

  for (const c of checks) {
    const res = await query(`SELECT COUNT(*)::int AS count FROM ${c.table}`);
    const actual = res.rows[0].count;
    const ok = actual >= c.expected;
    if (!ok) mismatchCount += 1;
    report.push({
      table: c.table,
      sourceExpected: c.expected,
      postgresActual: actual,
      status: ok ? "OK" : "MISMATCH",
    });
  }

  // Referential integrity checks (orphan FKs / cross-category mismatches)
  const integrityQueries = [
    {
      name: "orphan_category_options",
      sql: `SELECT COUNT(*)::int AS c FROM category_options co
            LEFT JOIN categories c ON c.id = co.category_id WHERE c.id IS NULL`,
    },
    {
      name: "cross_category_product_options",
      sql: `SELECT COUNT(*)::int AS c FROM products p
            JOIN category_options co ON co.id = p.option_id
            WHERE p.category_id IS DISTINCT FROM co.category_id`,
    },
    {
      name: "orphan_product_variants",
      sql: `SELECT COUNT(*)::int AS c FROM product_variants pv
            LEFT JOIN products p ON p.id = pv.product_id WHERE p.id IS NULL`,
    },
    {
      name: "orphan_order_items",
      sql: `SELECT COUNT(*)::int AS c FROM store_order_items oi
            LEFT JOIN store_orders o ON o.id = oi.order_id WHERE o.id IS NULL`,
    },
  ];

  const integrityResults = [];
  let integrityErrors = 0;
  for (const iq of integrityQueries) {
    const res = await query(iq.sql);
    const count = res.rows[0].c;
    if (count > 0) integrityErrors += 1;
    integrityResults.push({ check: iq.name, violations: count });
  }

  console.log("=== Record Count Parity ===");
  console.table(report);
  console.log("=== Foreign-Key Integrity ===");
  console.table(integrityResults);

  if (mismatchCount > 0 || integrityErrors > 0) {
    throw new Error(
      `Verification failed: ${mismatchCount} count mismatch(es), ${integrityErrors} integrity error(s).`
    );
  }

  console.log("Migration verification passed: 0 count mismatches, 0 orphan FKs.");
}

main()
  .catch((error) => {
    console.error("Verification failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // ignore
    }
  });
