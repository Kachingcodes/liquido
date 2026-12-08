import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError, mapProductRow } from "@/lib/api-helpers";
import { fetchProductsWithVariants } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("products", "view");
  if (errorResponse) return errorResponse;

  try {
    const products = await fetchProductsWithVariants({ visibleOnly: false });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/admin/products error:", error.message);
    return jsonError("Failed to fetch products.", 500);
  }
}

export async function POST(request) {
  const { adminContext, errorResponse } = await requirePermission(
    "products",
    "create"
  );
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const categoryId = String(body?.categories?.id || body?.categoryId || "").trim();
    const optionId = String(body?.options?.id || body?.optionId || "").trim();
    const variants = Array.isArray(body?.variants) ? body.variants : [];
    const isVisible = body?.isVisible !== false;
    const minOrderQtyRaw = body?.minOrderQty ?? 1;
    const minOrderQty = Number(minOrderQtyRaw);
    if (!Number.isInteger(minOrderQty) || minOrderQty < 1) {
      return jsonError(
        "Minimum purchase quantity must be a whole number of at least 1.",
        400
      );
    }
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!name || !categoryId || !optionId || variants.length === 0) {
      return jsonError(
        "Product name, category, option, and at least one variant are required.",
        400
      );
    }

    const imagePublicId =
      typeof body?.image === "object" ? body.image?.publicId || null : null;
    const imageSecureUrl =
      typeof body?.image === "string"
        ? body.image.trim() || null
        : body?.image?.secureUrl || body?.image?.url || null;

    for (const v of variants) {
      const price = Number(v?.price);
      const stock = Number.parseInt(v?.stock ?? 0, 10);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
        return jsonError("Each variant requires non-negative price and stock.", 400);
      }
    }

    const created = await withTransaction(async (client) => {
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

      const prodRes = customId
        ? await client.query(
            `INSERT INTO products
              (id, name, category_id, option_id, category_name_snapshot, option_name_snapshot,
               image_public_id, image_secure_url, is_visible, min_order_qty)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [
              customId,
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
          )
        : await client.query(
            `INSERT INTO products
              (name, category_id, option_id, category_name_snapshot, option_name_snapshot,
               image_public_id, image_secure_url, is_visible, min_order_qty)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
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

      const prodRow = prodRes.rows[0];
      const insertedVariants = [];

      for (let i = 0; i < variants.length; i += 1) {
        const v = variants[i];
        const variantId =
          typeof v.variantId === "string" && v.variantId.trim()
            ? v.variantId.trim()
            : undefined;
        const volume = String(v.volume ?? "").trim();
        const packSize = String(v.packSize ?? "").trim();
        const price = Number(v.price);
        const stock = Number.parseInt(v.stock ?? 0, 10);

        const varRes = variantId
          ? await client.query(
              `INSERT INTO product_variants
                (id, product_id, volume, pack_size, price, stock, sort_order)
               VALUES ($1, $2, $3, $4, $5, $6, $7)
               RETURNING *`,
              [variantId, prodRow.id, volume, packSize, price, stock, i]
            )
          : await client.query(
              `INSERT INTO product_variants
                (product_id, volume, pack_size, price, stock, sort_order)
               VALUES ($1, $2, $3, $4, $5, $6)
               RETURNING *`,
              [prodRow.id, volume, packSize, price, stock, i]
            );
        insertedVariants.push(varRes.rows[0]);
      }

      const resultProduct = mapProductRow(
        { ...prodRow, category_name: catSnap, option_name: optSnap },
        insertedVariants
      );

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "products",
        action: "create",
        targetType: "product",
        targetId: resultProduct.id,
        targetLabel: resultProduct.name,
        previousValue: null,
        newValue: {
          name: resultProduct.name,
          isVisible: resultProduct.isVisible,
          minOrderQty: resultProduct.minOrderQty,
          variantCount: insertedVariants.length,
        },
      });

      return resultProduct;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/products error:", error.message);
    return jsonError(error.message || "Failed to save product.", error.status || 500);
  }
}
