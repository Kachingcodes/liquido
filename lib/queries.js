import { query } from "./db.js";
import { mapOrderRow, mapProductRow } from "./api-helpers.js";

/**
 * Fetches products (optionally filtered to visible-only) along with variants and category/option names.
 */
export async function fetchProductsWithVariants({ visibleOnly = false } = {}) {
  const whereClause = visibleOnly ? "WHERE p.is_visible = TRUE" : "";
  const productsRes = await query(
    `SELECT p.*, c.name AS category_name, co.name AS option_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN category_options co ON co.id = p.option_id
     ${whereClause}
     ORDER BY p.name ASC`
  );

  if (productsRes.rows.length === 0) {
    return [];
  }

  const productIds = productsRes.rows.map((p) => p.id);
  const variantsRes = await query(
    `SELECT *
     FROM product_variants
     WHERE product_id = ANY($1::text[])
     ORDER BY sort_order ASC, id ASC`,
    [productIds]
  );

  const variantsByProduct = new Map();
  for (const v of variantsRes.rows) {
    if (!variantsByProduct.has(v.product_id)) {
      variantsByProduct.set(v.product_id, []);
    }
    variantsByProduct.get(v.product_id).push(v);
  }

  return productsRes.rows.map((row) =>
    mapProductRow(row, variantsByProduct.get(row.id) || [])
  );
}

/**
 * Fetches categories with nested options (filtered by active flags when publicOnly = true).
 */
export async function fetchCategoriesWithOptions({ publicOnly = false } = {}) {
  const catWhere = publicOnly ? "WHERE active = TRUE" : "";
  const catRes = await query(
    `SELECT id, name, active, created_at
     FROM categories
     ${catWhere}
     ORDER BY name ASC`
  );

  if (catRes.rows.length === 0) {
    return [];
  }

  const categoryIds = catRes.rows.map((c) => c.id);
  const optRes = await query(
    `SELECT id, category_id, name, active, is_visible, created_at
     FROM category_options
     WHERE category_id = ANY($1::text[])
     ORDER BY name ASC`,
    [categoryIds]
  );

  const optionsByCat = new Map();
  for (const o of optRes.rows) {
    if (!optionsByCat.has(o.category_id)) {
      optionsByCat.set(o.category_id, []);
    }
    optionsByCat.get(o.category_id).push({
      id: o.id,
      categoryId: o.category_id,
      name: o.name,
      active: Boolean(o.active),
      isVisible: Boolean(o.is_visible),
    });
  }

  return catRes.rows.map((c) => ({
    id: c.id,
    name: c.name,
    active: Boolean(c.active),
    options: optionsByCat.get(c.id) || [],
  }));
}

/**
 * Fetches all store orders with their nested line items, newest first.
 */
export async function fetchOrdersWithItems() {
  const ordersRes = await query(
    `SELECT *
     FROM store_orders
     ORDER BY ordered_at DESC`
  );

  if (ordersRes.rows.length === 0) {
    return [];
  }

  const orderIds = ordersRes.rows.map((o) => o.id);
  const itemsRes = await query(
    `SELECT *
     FROM store_order_items
     WHERE order_id = ANY($1::text[])
     ORDER BY id ASC`,
    [orderIds]
  );

  const itemsByOrder = new Map();
  for (const item of itemsRes.rows) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id).push(item);
  }

  return ordersRes.rows.map((o) =>
    mapOrderRow(o, itemsByOrder.get(o.id) || [])
  );
}
