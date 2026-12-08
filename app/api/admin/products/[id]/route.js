import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, mapProductRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    // Fast path: visibility toggle only
    if (
      typeof body?.isVisible === "boolean" &&
      body.name === undefined &&
      body.variants === undefined
    ) {
      const { rows } = await query(
        `UPDATE products
         SET is_visible = $2, updated_at = NOW()
         WHERE id = $1
         RETURNING id, is_visible`,
        [id, body.isVisible]
      );
      if (rows.length === 0) return jsonError("Product not found.", 404);
      return NextResponse.json({ id: rows[0].id, isVisible: rows[0].is_visible });
    }

    const name = String(body?.name || "").trim();
    const categoryId = String(body?.categories?.id || body?.categoryId || "").trim();
    const optionId = String(body?.options?.id || body?.optionId || "").trim();
    const variants = Array.isArray(body?.variants) ? body.variants : [];
    const isVisible = body?.isVisible !== false;
    let minOrderQty = null;
    if (body?.minOrderQty !== undefined) {
      const parsedMin = Number(body.minOrderQty);
      if (!Number.isInteger(parsedMin) || parsedMin < 1) {
        return jsonError(
          "Minimum purchase quantity must be a whole number of at least 1.",
          400
        );
      }
      minOrderQty = parsedMin;
    }

    if (!name || !categoryId || !optionId || variants.length === 0) {
      return jsonError(
        "Product name, category, option, and at least one variant are required.",
        400
      );
    }

    for (const v of variants) {
      const price = Number(v?.price);
      const stock = Number.parseInt(v?.stock ?? 0, 10);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
        return jsonError("Each variant requires non-negative price and stock.", 400);
      }
    }

    const imagePublicId =
      typeof body?.image === "object" ? body.image?.publicId || null : null;
    const imageSecureUrl =
      typeof body?.image === "string"
        ? body.image.trim() || null
        : body?.image?.secureUrl || body?.image?.url || null;

    const updated = await withTransaction(async (client) => {
      const pairRes = await client.query(
        `SELECT c.name AS category_name, co.name AS option_name
         FROM category_options co
         JOIN categories c ON c.id = co.category_id
         WHERE co.category_id = $1 AND co.id = $2
         LIMIT 1`,
        [categoryId, optionId]
      );
      if (pairRes.rows.length === 0) {
        throw Object.assign(
          new Error("Selected option does not belong to the selected category."),
          { status: 400 }
        );
      }

      const { category_name: catSnap, option_name: optSnap } = pairRes.rows[0];

      const prodRes = await client.query(
        `UPDATE products
         SET name = $2,
             category_id = $3,
             option_id = $4,
             category_name_snapshot = $5,
             option_name_snapshot = $6,
             image_public_id = $7,
             image_secure_url = $8,
             is_visible = $9,
             min_order_qty = COALESCE($10, min_order_qty),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [
          id,
          name,
          categoryId,
          optionId,
          catSnap,
          optSnap,
          imagePublicId,
          imageSecureUrl,
          isVisible,
          minOrderQty,
        ]
      );
      if (prodRes.rows.length === 0) {
        throw Object.assign(new Error("Product not found."), { status: 404 });
      }

      const existingVarsRes = await client.query(
        "SELECT id FROM product_variants WHERE product_id = $1",
        [id]
      );
      const existingIds = new Set(existingVarsRes.rows.map((r) => r.id));
      const keptIds = new Set();
      const upsertedVariants = [];

      for (let i = 0; i < variants.length; i += 1) {
        const v = variants[i];
        const vid =
          typeof v.variantId === "string" && v.variantId.trim()
            ? v.variantId.trim()
            : typeof v.id === "string" && v.id.trim()
              ? v.id.trim()
              : null;

        const volume = String(v.volume ?? "").trim();
        const packSize = String(v.packSize ?? "").trim();
        const price = Number(v.price);
        const stock = Number.parseInt(v.stock ?? 0, 10);

        if (vid && existingIds.has(vid)) {
          keptIds.add(vid);
          const uRes = await client.query(
            `UPDATE product_variants
             SET volume = $2, pack_size = $3, price = $4, stock = $5, sort_order = $6
             WHERE id = $1 AND product_id = $7
             RETURNING *`,
            [vid, volume, packSize, price, stock, i, id]
          );
          upsertedVariants.push(uRes.rows[0]);
        } else {
          const iRes = vid
            ? await client.query(
                `INSERT INTO product_variants
                  (id, product_id, volume, pack_size, price, stock, sort_order)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [vid, id, volume, packSize, price, stock, i]
              )
            : await client.query(
                `INSERT INTO product_variants
                  (product_id, volume, pack_size, price, stock, sort_order)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING *`,
                [id, volume, packSize, price, stock, i]
              );
          keptIds.add(iRes.rows[0].id);
          upsertedVariants.push(iRes.rows[0]);
        }
      }

      const toRemove = [...existingIds].filter((oldId) => !keptIds.has(oldId));
      if (toRemove.length > 0) {
        await client.query(
          `DELETE FROM product_variants
           WHERE product_id = $1 AND id = ANY($2::text[])`,
          [id, toRemove]
        );
      }

      return mapProductRow(
        { ...prodRes.rows[0], category_name: catSnap, option_name: optSnap },
        upsertedVariants
      );
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("PATCH /api/admin/products/[id] error:", error.message);
    return jsonError(error.message || "Failed to update product.", error.status || 500);
  }
}

export async function DELETE(_request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rowCount } = await query("DELETE FROM products WHERE id = $1", [id]);
    if (rowCount === 0) return jsonError("Product not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/products/[id] error:", error.message);
    return jsonError("Failed to delete product.", 500);
  }
}
