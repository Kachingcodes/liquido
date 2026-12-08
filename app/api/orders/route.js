import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { jsonError, mapOrderRow } from "@/lib/api-helpers";
import { normalizeMinOrderQty, parsePrice } from "@/lib/pricing";

/**
 * Extracts image publicId/secureUrl from string or object item payloads.
 */
function parseItemImage(image) {
  if (!image) return { publicId: null, secureUrl: null };
  if (typeof image === "string") {
    return { publicId: null, secureUrl: image.trim() || null };
  }
  if (typeof image === "object") {
    return {
      publicId: image.publicId || null,
      secureUrl: image.secureUrl || image.url || null,
    };
  }
  return { publicId: null, secureUrl: null };
}

/**
 * Resolves a catalog variant row joined with its parent product metadata.
 */
async function resolveCatalogVariant(client, item) {
  if (item.variantId && !String(item.variantId).startsWith("hero-")) {
    const res = await client.query(
      `SELECT pv.*, p.id AS prod_id, p.name AS prod_name, p.min_order_qty, p.is_visible,
              p.category_name_snapshot, p.option_name_snapshot, p.image_public_id, p.image_secure_url
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.id = $1
       LIMIT 1`,
      [String(item.variantId)]
    );
    if (res.rows[0]) return res.rows[0];
  }

  if (item.productId) {
    const volume = String(item.volume ?? "").trim();
    const packSize = String(item.packSize ?? "").trim();
    const res = await client.query(
      `SELECT pv.*, p.id AS prod_id, p.name AS prod_name, p.min_order_qty, p.is_visible,
              p.category_name_snapshot, p.option_name_snapshot, p.image_public_id, p.image_secure_url
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.product_id = $1 AND pv.volume = $2 AND COALESCE(pv.pack_size, '') = $3
       LIMIT 1`,
      [String(item.productId), volume, packSize]
    );
    if (res.rows[0]) return res.rows[0];
  }

  return null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body?.items) ? body.items : [];
    const location = String(body?.location || "").trim();
    const time = String(body?.time || "").trim();
    const payment = String(body?.payment || "").trim();
    const orderCode = String(body?.id || Date.now().toString()).trim();
    const customId =
      typeof body?.dbId === "string" && body.dbId.startsWith("test-")
        ? body.dbId
        : null;

    if (items.length === 0) {
      return jsonError("Order must include at least one item.", 400);
    }
    if (!location || !time || !payment) {
      return jsonError("Location, delivery time, and payment method are required.", 400);
    }

    for (const item of items) {
      const qty = Number(item?.qty ?? item?.quantity ?? 0);
      if (!Number.isInteger(qty) || qty <= 0) {
        return jsonError("Invalid order item quantity.", 400);
      }
    }

    const createdOrder = await withTransaction(async (client) => {
      // Load delivery fee for location from authoritative database table
      const feeRes = await client.query(
        `SELECT fees
         FROM delivery_fees
         WHERE LOWER(name) = LOWER($1) AND active = TRUE
         LIMIT 1`,
        [location]
      );
      const deliveryFee = feeRes.rows[0] ? Number(feeRes.rows[0].fees) : 0;

      // Lazy-load Hero Info slides if needed for promotional items
      let cachedHeroSlides = null;
      async function getHeroSlides() {
        if (cachedHeroSlides !== null) return cachedHeroSlides;
        const cfgRes = await client.query(
          "SELECT data FROM site_config WHERE key = 'settings' LIMIT 1"
        );
        cachedHeroSlides = Array.isArray(cfgRes.rows[0]?.data?.hero?.slides)
          ? cfgRes.rows[0].data.hero.slides
          : [];
        return cachedHeroSlides;
      }

      const resolvedItems = [];
      let itemsSubtotal = 0;

      for (const item of items) {
        const qty = Number.parseInt(item.qty ?? item.quantity ?? 1, 10);
        const variantRow = await resolveCatalogVariant(client, item);

        if (variantRow) {
          if (variantRow.is_visible === false) {
            throw Object.assign(
              new Error(`"${variantRow.prod_name}" is currently unavailable.`),
              { status: 400 }
            );
          }

          const minOrderQty = normalizeMinOrderQty(variantRow.min_order_qty, 1);
          if (qty < minOrderQty) {
            throw Object.assign(
              new Error(
                `Minimum purchase quantity for "${variantRow.prod_name}" is ${minOrderQty} unit${minOrderQty === 1 ? "" : "s"}.`
              ),
              { status: 400 }
            );
          }

          const authoritativePrice = Number(variantRow.price);
          itemsSubtotal += authoritativePrice * qty;

          const fallbackImg = parseItemImage(item.image);
          resolvedItems.push({
            productId: variantRow.prod_id,
            variantId: variantRow.id,
            cartItemId: String(item.id || variantRow.id),
            productName: variantRow.prod_name,
            catSnap:
              String(item.categories || item.category || "") ||
              variantRow.category_name_snapshot ||
              "",
            optSnap:
              String(item.options || item.option || "") ||
              variantRow.option_name_snapshot ||
              "",
            volume: variantRow.volume ?? String(item.volume ?? ""),
            packSize: variantRow.pack_size ?? String(item.packSize ?? ""),
            unitPrice: authoritativePrice,
            qty,
            imagePublicId: variantRow.image_public_id || fallbackImg.publicId,
            imageSecureUrl: variantRow.image_secure_url || fallbackImg.secureUrl,
          });
          continue;
        }

        // Otherwise resolve against Hero Info configured slides
        const slides = await getHeroSlides();
        const rawSlideId = String(
          item.heroSlideId ||
            (String(item.id || "").startsWith("hero-")
              ? String(item.id).slice(5)
              : item.id || "")
        ).trim();
        const slideTitle = String(item.adTitle || item.name || "").trim();

        const matchedSlide = slides.find(
          (s) =>
            (rawSlideId && s.id === rawSlideId) ||
            (slideTitle &&
              String(s.adTitle || "").trim().toLowerCase() === slideTitle.toLowerCase())
        );

        if (!matchedSlide) {
          throw Object.assign(
            new Error(
              `Product "${slideTitle || "item"}" could not be verified. Please refresh your cart.`
            ),
            { status: 400 }
          );
        }

        const authoritativePrice = parsePrice(matchedSlide.price);
        if (authoritativePrice === null) {
          throw Object.assign(
            new Error(
              `Configured price for "${matchedSlide.adTitle || "promotional item"}" is invalid.`
            ),
            { status: 400 }
          );
        }

        const minOrderQty = normalizeMinOrderQty(matchedSlide.minOrderQty, 1);
        if (qty < minOrderQty) {
          throw Object.assign(
            new Error(
              `Minimum purchase quantity for "${matchedSlide.adTitle || "promotional item"}" is ${minOrderQty} unit${minOrderQty === 1 ? "" : "s"}.`
            ),
            { status: 400 }
          );
        }

        itemsSubtotal += authoritativePrice * qty;
        const slideImg = parseItemImage(matchedSlide.image || item.image);

        resolvedItems.push({
          productId: null,
          variantId: null,
          cartItemId: String(item.id || `hero-${matchedSlide.id}`),
          productName: matchedSlide.adTitle || slideTitle || "Promotional Product",
          catSnap: String(item.categories || item.category || "Promotional"),
          optSnap: String(item.options || item.option || ""),
          volume: String(item.volume || matchedSlide.adDiscount || "Promo"),
          packSize: String(item.packSize || ""),
          unitPrice: authoritativePrice,
          qty,
          imagePublicId: slideImg.publicId,
          imageSecureUrl: slideImg.secureUrl,
        });
      }

      const authoritativeTotal = itemsSubtotal + deliveryFee;

      const orderRes = customId
        ? await client.query(
            `INSERT INTO store_orders
              (id, order_code, total, ordered_at, location, delivery_time, payment_method, client_name, payment_status, inventory_updated)
             VALUES ($1, $2, $3, NOW(), $4, $5, $6, '', FALSE, FALSE)
             RETURNING *`,
            [customId, orderCode, authoritativeTotal, location, time, payment]
          )
        : await client.query(
            `INSERT INTO store_orders
              (order_code, total, ordered_at, location, delivery_time, payment_method, client_name, payment_status, inventory_updated)
             VALUES ($1, $2, NOW(), $3, $4, $5, '', FALSE, FALSE)
             RETURNING *`,
            [orderCode, authoritativeTotal, location, time, payment]
          );

      const orderRow = orderRes.rows[0];
      const insertedItems = [];

      for (const rItem of resolvedItems) {
        const itemRes = await client.query(
          `INSERT INTO store_order_items
            (order_id, product_id, variant_id, cart_item_id, product_name,
             category_name_snapshot, option_name_snapshot, volume, pack_size,
             unit_price, qty, image_public_id, image_secure_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           RETURNING *`,
          [
            orderRow.id,
            rItem.productId,
            rItem.variantId,
            rItem.cartItemId,
            rItem.productName,
            rItem.catSnap,
            rItem.optSnap,
            rItem.volume,
            rItem.packSize,
            rItem.unitPrice,
            rItem.qty,
            rItem.imagePublicId,
            rItem.imageSecureUrl,
          ]
        );
        insertedItems.push(itemRes.rows[0]);
      }

      return mapOrderRow(orderRow, insertedItems);
    });

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error.message);
    return jsonError(error.message || "Failed to place order.", error.status || 500);
  }
}
