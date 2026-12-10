import { NextResponse } from "next/server";

/**
 * Formats an image row into the shape expected by ProductImage.jsx and frontend components.
 */
export function formatProductImage(publicId, secureUrl) {
  if (publicId) {
    return {
      publicId,
      secureUrl: secureUrl || "",
    };
  }
  if (secureUrl) {
    return secureUrl;
  }
  return null;
}

/**
 * Formats a product row + its variants array into the canonical JSON payload.
 */
export function mapProductRow(row, variants = []) {
  return {
    id: row.id,
    name: row.name,
    categories:
      row.category_id || row.category_name_snapshot
        ? {
            id: row.category_id || "",
            name: row.category_name || row.category_name_snapshot || "",
          }
        : null,
    options:
      row.option_id || row.option_name_snapshot
        ? {
            id: row.option_id || "",
            name: row.option_name || row.option_name_snapshot || "",
          }
        : null,
    image: formatProductImage(row.image_public_id, row.image_secure_url),
    variants: variants.map((v) => ({
      id: v.id,
      variantId: v.id,
      volume: v.volume,
      packSize: v.pack_size ?? "",
      price: Number(v.price),
      stock: Number(v.stock),
    })),
    isVisible: row.is_visible,
    minOrderQty: Math.max(1, Number(row.min_order_qty || 1)),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

/**
 * Formats a store_orders row + its items into the canonical JSON payload.
 */
export function mapOrderRow(row, items = []) {
  const rawOrderStatus =
    typeof row.order_status === "string"
      ? row.order_status.trim().toLowerCase()
      : "";
  const orderStatus = ["processing", "completed", "cancelled"].includes(
    rawOrderStatus
  )
    ? rawOrderStatus
    : row.payment_status
      ? "completed"
      : "processing";

  return {
    firestoreId: row.id,
    dbId: row.id,
    id: row.order_code,
    total: Number(row.total),
    date: row.ordered_at ? new Date(row.ordered_at).toISOString() : null,
    location: row.location,
    time: row.delivery_time,
    payment: row.payment_method,
    clientName: row.client_name,
    paymentStatus: Boolean(row.payment_status),
    inventoryUpdated: Boolean(row.inventory_updated),
    orderStatus,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    items: items.map((it) => ({
      id: it.cart_item_id || it.id,
      itemRowId: it.id,
      productId: it.product_id || null,
      variantId: it.variant_id || null,
      name: it.product_name,
      categories: it.category_name_snapshot || "",
      options: it.option_name_snapshot || "",
      volume: it.volume || "",
      packSize: it.pack_size || "",
      price: Number(it.unit_price),
      qty: Number(it.qty),
      image: formatProductImage(it.image_public_id, it.image_secure_url),
    })),
  };
}

/**
 * Formats a bulk_orders row into camelCase payload.
 */
export function mapBulkOrderRow(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    eventType: row.event_type,
    eventDate: row.event_date,
    setupTime: row.setup_time,
    location: row.location,
    guests: row.guests,
    drinks: row.drinks,
    chilledDrinks: Boolean(row.chilled_drinks),
    notes: row.notes,
    price: row.price === null ? 0 : Number(row.price),
    paid: Boolean(row.paid),
    status: row.status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

/**
 * Formats an inquiries row into camelCase payload.
 */
export function mapInquiryRow(row) {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    contact: row.contact,
    social: row.social,
    message: row.message,
    question: row.question,
    answer: row.answer,
    status: row.status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

/**
 * Formats a testimonials row into camelCase payload.
 */
export function mapTestimonialRow(row, { includeContact = false } = {}) {
  const base = {
    id: row.id,
    name: row.name,
    rating: Number(row.rating),
    review: row.review,
    approved: Boolean(row.approved),
    isVisible: Boolean(row.is_visible),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };

  if (includeContact) {
    base.phone = row.phone || "";
    base.email = row.email || "";
  }

  return base;
}

/**
 * Returns a consistent JSON error response without leaking internal stack details.
 */
export function jsonError(message, status = 500) {
  return NextResponse.json({ error: message }, { status });
}
