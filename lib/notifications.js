export const LOW_STOCK_THRESHOLD = 2;

/**
 * Finds all product variants with stock <= threshold (default 2 units) that need refilling.
 */
export function getLowStockAlerts(products = [], threshold = LOW_STOCK_THRESHOLD) {
  const alerts = [];

  for (const product of Array.isArray(products) ? products : []) {
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    for (const variant of variants) {
      const stock = Number(variant?.stock ?? 0);
      if (!Number.isFinite(stock) || stock > threshold) continue;

      const variantLabel = [
        variant?.volume,
        variant?.packSize ? `Pack of ${variant.packSize}` : "",
      ]
        .filter(Boolean)
        .join(" • ");

      const variantId = variant?.variantId || variant?.id || "default";
      alerts.push({
        id: `low-stock-${product.id}-${variantId}-${stock}`,
        type: "low_stock",
        severity: stock === 0 ? "critical" : "warning",
        title: stock === 0 ? `Out of stock: ${product.name}` : `Refill needed: ${product.name}`,
        message: `${variantLabel || "Default variant"} — ${
          stock === 0 ? "0 units left" : `${stock} unit${stock === 1 ? "" : "s"} remaining`
        }`,
        href: "/admin/products",
        productId: product.id,
        product,
        variantId,
        stock,
        timestamp: product.updatedAt || product.createdAt || null,
      });
    }
  }

  // Sort lowest stock first (0 -> 1 -> 2), then by product name
  alerts.sort((a, b) => {
    if (a.stock !== b.stock) return a.stock - b.stock;
    return String(a.title).localeCompare(String(b.title));
  });

  return alerts;
}

/**
 * Builds unified actionable notifications for the Admin Dashboard bell:
 * unpaid/new store orders, new bulk orders, unread messages/inquiries,
 * pending testimonials, and low-stock (<= 2 units) refill alerts.
 */
export function getDashboardAlerts({
  orders = [],
  bulkOrders = [],
  inquiries = [],
  testimonials = [],
  products = [],
  lowStockThreshold = LOW_STOCK_THRESHOLD,
} = {}) {
  const orderAlerts = (Array.isArray(orders) ? orders : [])
    .filter((o) => o?.paymentStatus !== true)
    .map((o) => ({
      id: `order-${o.firestoreId || o.dbId || o.id}`,
      type: "order",
      severity: "info",
      title: `Unpaid order #${o.id}`,
      message: `${o.clientName || o.location || "Customer"} • ₦${Number(o.total || 0).toLocaleString()} (${o.payment || "Pending"})`,
      href: "/admin/orders",
      timestamp: o.date || o.createdAt || null,
    }));

  const bulkAlerts = (Array.isArray(bulkOrders) ? bulkOrders : [])
    .filter((b) => String(b?.status || "new").toLowerCase() === "new")
    .map((b) => ({
      id: `bulk-${b.id}`,
      type: "bulk_order",
      severity: "info",
      title: `New bulk order: ${b.name || "Customer"}`,
      message: `${b.eventType || "Event"} • ${b.location || "Location TBD"}`,
      href: "/admin/bulkorders",
      timestamp: b.createdAt || null,
    }));

  const inquiryAlerts = (Array.isArray(inquiries) ? inquiries : [])
    .filter((m) => String(m?.status || "new").toLowerCase() === "new")
    .map((m) => ({
      id: `inquiry-${m.id}`,
      type: "inquiry",
      severity: "info",
      title:
        m.type === "FAQ"
          ? `New FAQ question from ${m.name || "Visitor"}`
          : `New message from ${m.name || "Visitor"}`,
      message: (m.message || m.question || "New inquiry received").slice(0, 90),
      href: "/admin/messages",
      timestamp: m.createdAt || null,
    }));

  const testimonialAlerts = (Array.isArray(testimonials) ? testimonials : [])
    .filter((t) => t?.approved !== true)
    .map((t) => ({
      id: `testimonial-${t.id}`,
      type: "testimonial",
      severity: "info",
      title: `Pending review from ${t.name || "Customer"}`,
      message: `${t.rating || 5}/5 ★ — "${String(t.review || "").slice(0, 75)}"`,
      href: "/admin/testimonials",
      timestamp: t.createdAt || null,
    }));

  const lowStockAlerts = getLowStockAlerts(products, lowStockThreshold);

  const all = [
    ...lowStockAlerts,
    ...inquiryAlerts,
    ...bulkAlerts,
    ...orderAlerts,
    ...testimonialAlerts,
  ];

  return {
    alerts: all,
    counts: {
      total: all.length,
      lowStock: lowStockAlerts.length,
      inquiries: inquiryAlerts.length,
      bulkOrders: bulkAlerts.length,
      orders: orderAlerts.length,
      testimonials: testimonialAlerts.length,
    },
  };
}
