import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getPool, withTransaction } from "../lib/db.js";
import {
  getLatestBackupPath,
  loadLocalEnv,
  parseTimestamp,
} from "./_shared.mjs";

/**
 * Extracts image publicId and secureUrl from object or legacy plain URL string.
 */
function normalizeImage(image) {
  if (!image) return { publicId: null, secureUrl: null };
  if (typeof image === "string") {
    return { publicId: null, secureUrl: image.trim() || null };
  }
  if (typeof image === "object") {
    return {
      publicId: image.publicId || image.public_id || null,
      secureUrl: image.secureUrl || image.secure_url || image.url || null,
    };
  }
  return { publicId: null, secureUrl: null };
}

/**
 * Normalizes booleans safely while respecting an explicit fallback default.
 */
function normalizeBool(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "true" || lower === "paid" || lower === "yes") return true;
    if (lower === "false" || lower === "unpaid" || lower === "no") return false;
  }
  return fallback;
}

/**
 * Logs per-collection migration metrics cleanly.
 */
async function recordMigrationLog(client, runId, stat) {
  await client.query(
    `INSERT INTO migration_log
      (run_id, collection_name, source_count, inserted_count, skipped_count, error_count, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      runId,
      stat.collection,
      stat.source,
      stat.inserted,
      stat.skipped,
      stat.errors,
      JSON.stringify(stat.notes || {}),
    ]
  );
}

async function main() {
  loadLocalEnv();

  const backupPath = getLatestBackupPath();
  if (!backupPath) {
    throw new Error(
      "No verified Firestore backup found. Run `node scripts/backup-firestore.mjs` first."
    );
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const col = backup.collections;
  const runId = `mig-${crypto.randomUUID().slice(0, 8)}`;
  const summary = [];

  console.log(`Starting idempotent migration (${runId}) from ${path.relative(process.cwd(), backupPath)}...`);

  await withTransaction(async (client) => {
    // 1. Categories
    const categoryNameMap = new Map();
    let catIns = 0;
    let catSkip = 0;
    for (const c of col.categories || []) {
      const id = c.firestoreId || c.id;
      const name = (c.name || "").trim();
      categoryNameMap.set(name.toLowerCase(), id);
      const res = await client.query(
        `INSERT INTO categories (id, name, active)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [id, name, normalizeBool(c.active, true)]
      );
      if (res.rowCount > 0) catIns += 1;
      else catSkip += 1;
    }
    summary.push({ collection: "categories", source: (col.categories || []).length, inserted: catIns, skipped: catSkip, errors: 0 });

    // 2. Category Options
    const optionKeyMap = new Map(); // `${categoryId}::${lowerName}` -> optionId
    let optIns = 0;
    let optSkip = 0;
    for (const o of col.categoryOptions || []) {
      const id = o.firestoreId || o.id;
      const categoryId = o.categoryId;
      const name = (o.name || "").trim();
      optionKeyMap.set(`${categoryId}::${name.toLowerCase()}`, id);
      const activeRaw = o.active !== undefined ? o.active : o["active "];
      const res = await client.query(
        `INSERT INTO category_options (id, category_id, name, active, is_visible)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          categoryId,
          name,
          normalizeBool(activeRaw, true),
          normalizeBool(o.isVisible, true),
        ]
      );
      if (res.rowCount > 0) optIns += 1;
      else optSkip += 1;
    }
    summary.push({ collection: "category_options", source: (col.categoryOptions || []).length, inserted: optIns, skipped: optSkip, errors: 0 });

    // 3. Products + Variants
    let prodIns = 0;
    let prodSkip = 0;
    let varIns = 0;
    let varSkip = 0;
    let varSourceCount = 0;
    const validProductIds = new Set();
    const validVariantIds = new Set();
    const fallbackVariantLookup = new Map(); // `${productId}::${volume}::${pack}` -> variantId

    // Pre-fetch existing option pairs so FKs are guaranteed valid
    const { rows: existingOptions } = await client.query(
      "SELECT id, category_id FROM category_options"
    );
    const validCatOptPairs = new Set(
      existingOptions.map((r) => `${r.category_id}::${r.id}`)
    );

    for (const p of col.products || []) {
      const id = p.firestoreId || p.id;
      validProductIds.add(id);

      const catObj = typeof p.categories === "object" && p.categories ? p.categories : null;
      const optObj = typeof p.options === "object" && p.options ? p.options : null;

      const catName = (catObj?.name || (typeof p.categories === "string" ? p.categories : p.category) || "").trim();
      const optName = (optObj?.name || (typeof p.options === "string" ? p.options : p.option) || "").trim();

      let categoryId = catObj?.id || categoryNameMap.get(catName.toLowerCase()) || null;
      let optionId =
        optObj?.id ||
        (categoryId ? optionKeyMap.get(`${categoryId}::${optName.toLowerCase()}`) : null) ||
        null;

      // Guarantee composite FK validity without losing snapshot names
      if (optionId && (!categoryId || !validCatOptPairs.has(`${categoryId}::${optionId}`))) {
        optionId = null;
      }

      const img = normalizeImage(p.image);
      const createdAt = parseTimestamp(p.createdAt) || new Date();
      const updatedAt = parseTimestamp(p.updatedAt) || createdAt;

      const prodRes = await client.query(
        `INSERT INTO products
          (id, name, category_id, option_id, category_name_snapshot, option_name_snapshot,
           image_public_id, image_secure_url, is_visible, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          (p.name || "").trim() || "Unnamed Product",
          categoryId,
          optionId,
          catName || null,
          optName || null,
          img.publicId,
          img.secureUrl,
          normalizeBool(p.isVisible, true),
          createdAt,
          updatedAt,
        ]
      );
      if (prodRes.rowCount > 0) prodIns += 1;
      else prodSkip += 1;

      const rawVariants = Array.isArray(p.variants) ? p.variants : [];
      const variantsList =
        rawVariants.length > 0
          ? rawVariants
          : p.price !== undefined || p.volume !== undefined
            ? [{ volume: p.volume || "", packSize: "", price: Number(p.price || 0), stock: 0 }]
            : [];

      varSourceCount += variantsList.length;

      for (let idx = 0; idx < variantsList.length; idx += 1) {
        const v = variantsList[idx];
        const rawVid = typeof v.variantId === "string" && v.variantId.trim()
          ? v.variantId.trim()
          : typeof v.id === "string" && v.id.trim()
            ? v.id.trim()
            : `${id}-v${idx}`;

        validVariantIds.add(rawVid);
        const volume = String(v.volume ?? "").trim();
        const packSize = String(v.packSize ?? "").trim();
        fallbackVariantLookup.set(`${id}::${volume}::${packSize}`, rawVid);

        const price = Math.max(0, Number(v.price || 0));
        const stock = Math.max(0, Number.parseInt(v.stock ?? 0, 10) || 0);

        const varRes = await client.query(
          `INSERT INTO product_variants (id, product_id, volume, pack_size, price, stock, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [rawVid, id, volume, packSize, price, stock, idx]
        );
        if (varRes.rowCount > 0) varIns += 1;
        else varSkip += 1;
      }
    }
    summary.push({ collection: "products", source: (col.products || []).length, inserted: prodIns, skipped: prodSkip, errors: 0 });
    summary.push({ collection: "product_variants", source: varSourceCount, inserted: varIns, skipped: varSkip, errors: 0 });

    // 4. Delivery Fees
    let feeIns = 0;
    let feeSkip = 0;
    for (const d of col.deliveryFees || []) {
      const id = d.firestoreId || d.id;
      const feeAmount = Math.max(0, Number(d.fees ?? d.fee ?? 0));
      const res = await client.query(
        `INSERT INTO delivery_fees (id, name, fees, active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [id, (d.name || "").trim(), feeAmount, normalizeBool(d.active, true)]
      );
      if (res.rowCount > 0) feeIns += 1;
      else feeSkip += 1;
    }
    summary.push({ collection: "delivery_fees", source: (col.deliveryFees || []).length, inserted: feeIns, skipped: feeSkip, errors: 0 });

    // 5. Store Orders + Items
    let ordIns = 0;
    let ordSkip = 0;
    let itemIns = 0;
    let itemSkip = 0;
    let itemSourceCount = 0;

    for (const o of col.storesorders || []) {
      const id = o.firestoreId || o.id;
      const orderCode = String(o.embeddedId ?? o.id ?? id);
      const orderedAt = parseTimestamp(o.date) || new Date();
      const total = Math.max(0, Number(o.total || 0));

      const ordRes = await client.query(
        `INSERT INTO store_orders
          (id, order_code, total, ordered_at, location, delivery_time, payment_method,
           client_name, payment_status, inventory_updated, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          orderCode,
          total,
          orderedAt,
          String(o.location || ""),
          String(o.time || ""),
          String(o.payment || ""),
          String(o.clientName || ""),
          normalizeBool(o.paymentStatus, false),
          normalizeBool(o.inventoryUpdated, false),
          orderedAt,
        ]
      );
      if (ordRes.rowCount > 0) ordIns += 1;
      else ordSkip += 1;

      const items = Array.isArray(o.items) ? o.items : [];
      itemSourceCount += items.length;
      for (let idx = 0; idx < items.length; idx += 1) {
        const it = items[idx];
        const itemId = `${id}-item-${idx}`;
        const rawPid = it.productId && validProductIds.has(it.productId) ? it.productId : null;
        const volume = String(it.volume ?? "").trim();
        const packSize = String(it.packSize ?? "").trim();

        let rawVid = null;
        if (it.variantId && validVariantIds.has(it.variantId)) {
          rawVid = it.variantId;
        } else if (rawPid) {
          const matchedVid = fallbackVariantLookup.get(`${rawPid}::${volume}::${packSize}`);
          if (matchedVid && validVariantIds.has(matchedVid)) {
            rawVid = matchedVid;
          }
        }

        const itemImg = normalizeImage(it.image);
        const qty = Math.max(1, Number.parseInt(it.qty ?? it.quantity ?? 1, 10) || 1);
        const unitPrice = Math.max(0, Number(it.price || 0));
        const prodName = String(it.name || it.adTitle || "Product");
        const catSnap = String(it.categories || it.category || "");
        const optSnap = String(it.options || it.option || "");

        const itemRes = await client.query(
          `INSERT INTO store_order_items
            (id, order_id, product_id, variant_id, cart_item_id, product_name,
             category_name_snapshot, option_name_snapshot, volume, pack_size,
             unit_price, qty, image_public_id, image_secure_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT (id) DO NOTHING`,
          [
            itemId,
            id,
            rawPid,
            rawVid,
            String(it.id || ""),
            prodName,
            catSnap,
            optSnap,
            volume,
            packSize,
            unitPrice,
            qty,
            itemImg.publicId,
            itemImg.secureUrl,
          ]
        );
        if (itemRes.rowCount > 0) itemIns += 1;
        else itemSkip += 1;
      }
    }
    summary.push({ collection: "store_orders", source: (col.storesorders || []).length, inserted: ordIns, skipped: ordSkip, errors: 0 });
    summary.push({ collection: "store_order_items", source: itemSourceCount, inserted: itemIns, skipped: itemSkip, errors: 0 });

    // 6. Bulk Orders
    let bulkIns = 0;
    let bulkSkip = 0;
    for (const b of col.bulkOrders || []) {
      const id = b.firestoreId || b.id;
      const createdAt = parseTimestamp(b.createdAt) || new Date();
      const rawPrice = b.price === "" || b.price === undefined || b.price === null ? 0 : Math.max(0, Number(b.price) || 0);
      const res = await client.query(
        `INSERT INTO bulk_orders
          (id, name, phone, email, event_type, event_date, setup_time, location,
           guests, drinks, chilled_drinks, notes, price, paid, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          String(b.name || ""),
          String(b.phone || ""),
          String(b.email || ""),
          String(b.eventType || ""),
          String(b.eventDate || ""),
          String(b.setupTime || ""),
          String(b.location || ""),
          String(b.guests ?? ""),
          String(b.drinks || ""),
          normalizeBool(b.chilledDrinks, false),
          String(b.notes || ""),
          rawPrice,
          normalizeBool(b.paid, false),
          String(b.status || "pending"),
          createdAt,
        ]
      );
      if (res.rowCount > 0) bulkIns += 1;
      else bulkSkip += 1;
    }
    summary.push({ collection: "bulk_orders", source: (col.bulkOrders || []).length, inserted: bulkIns, skipped: bulkSkip, errors: 0 });

    // 7. Inquiries
    let inqIns = 0;
    let inqSkip = 0;
    for (const q of col.Inquiries || []) {
      const id = q.firestoreId || q.id;
      const createdAt = parseTimestamp(q.createdAt) || new Date();
      const type = q.type === "FAQ" ? "FAQ" : "ContactMsg";
      const status = q.status === "read" ? "read" : "new";
      const res = await client.query(
        `INSERT INTO inquiries
          (id, type, name, contact, social, message, question, answer, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          type,
          String(q.name || ""),
          String(q.contact || ""),
          String(q.social || ""),
          String(q.message || ""),
          String(q.question || ""),
          String(q.answer || ""),
          status,
          createdAt,
        ]
      );
      if (res.rowCount > 0) inqIns += 1;
      else inqSkip += 1;
    }
    summary.push({ collection: "inquiries", source: (col.Inquiries || []).length, inserted: inqIns, skipped: inqSkip, errors: 0 });

    // 8. Testimonials
    let testIns = 0;
    let testSkip = 0;
    for (const t of col.testimonials || []) {
      const id = t.firestoreId || t.id;
      const createdAt = parseTimestamp(t.createdAt) || new Date();
      const rating = Math.min(5, Math.max(1, Number.parseInt(t.rating ?? 5, 10) || 5));
      const res = await client.query(
        `INSERT INTO testimonials
          (id, name, phone, email, rating, review, approved, is_visible, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          String(t.name || ""),
          String(t.phone || ""),
          String(t.email || ""),
          rating,
          String(t.review || ""),
          normalizeBool(t.approved, false),
          normalizeBool(t.isVisible, false),
          createdAt,
        ]
      );
      if (res.rowCount > 0) testIns += 1;
      else testSkip += 1;
    }
    summary.push({ collection: "testimonials", source: (col.testimonials || []).length, inserted: testIns, skipped: testSkip, errors: 0 });

    // 9. FAQs
    let faqIns = 0;
    let faqSkip = 0;
    for (const f of col.faqs || []) {
      const id = f.firestoreId || f.id;
      const res = await client.query(
        `INSERT INTO faqs (id, question, answer, active)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [id, String(f.question || ""), String(f.answer || ""), normalizeBool(f.active, true)]
      );
      if (res.rowCount > 0) faqIns += 1;
      else faqSkip += 1;
    }
    summary.push({ collection: "faqs", source: (col.faqs || []).length, inserted: faqIns, skipped: faqSkip, errors: 0 });

    // 10. Site Config (`store_info` singleton docs)
    let cfgIns = 0;
    let cfgSkip = 0;
    const storeInfoEntries = Object.entries(col.store_info || {});
    for (const [key, data] of storeInfoEntries) {
      const updatedAt = parseTimestamp(data?.updatedAt) || new Date();
      const res = await client.query(
        `INSERT INTO site_config (key, data, updated_at)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO NOTHING`,
        [key, JSON.stringify(data || {}), updatedAt]
      );
      if (res.rowCount > 0) cfgIns += 1;
      else cfgSkip += 1;
    }
    summary.push({ collection: "site_config", source: storeInfoEntries.length, inserted: cfgIns, skipped: cfgSkip, errors: 0 });

    // 11. Trusted Adverts
    let advIns = 0;
    let advSkip = 0;
    for (const a of col.trusted_adverts || []) {
      const id = a.firestoreId || a.id;
      const createdAt = parseTimestamp(a.createdAt) || new Date();
      const res = await client.query(
        `INSERT INTO trusted_adverts (id, public_id, secure_url, original_filename, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          String(a.publicId || ""),
          String(a.secureUrl || ""),
          String(a.originalFilename || ""),
          createdAt,
        ]
      );
      if (res.rowCount > 0) advIns += 1;
      else advSkip += 1;
    }
    summary.push({ collection: "trusted_adverts", source: (col.trusted_adverts || []).length, inserted: advIns, skipped: advSkip, errors: 0 });

    // Record audit trail
    for (const stat of summary) {
      await recordMigrationLog(client, runId, stat);
    }
  });

  console.table(summary);
  console.log(`Migration run ${runId} committed cleanly.`);
}

main()
  .catch((error) => {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // ignore
    }
  });
