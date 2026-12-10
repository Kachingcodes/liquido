import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError, mapOrderRow } from "@/lib/api-helpers";

/**
 * Finds the matching variant row with a FOR UPDATE lock, preferring variant_id and falling back
 * to (product_id, volume, pack_size) when legacy/cart items omit variantId.
 */
async function lockVariantForOrderItem(client, item) {
  if (item.variant_id) {
    const res = await client.query(
      `SELECT pv.*, p.name AS product_title
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.id = $1
       FOR UPDATE OF pv`,
      [item.variant_id]
    );
    if (res.rows[0]) return res.rows[0];
  }

  if (item.product_id) {
    const res = await client.query(
      `SELECT pv.*, p.name AS product_title
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.product_id = $1
         AND pv.volume = $2
         AND COALESCE(pv.pack_size, '') = $3
       LIMIT 1
       FOR UPDATE OF pv`,
      [item.product_id, item.volume || "", item.pack_size || ""]
    );
    if (res.rows[0]) return res.rows[0];
  }

  return null;
}

const ALLOWED_ORDER_STATUSES = ["processing", "completed", "cancelled"];

export async function PATCH(request, { params }) {
  const body = await request.json();
  const isPaymentChange = typeof body?.paymentStatus === "boolean";
  const isClientEdit = typeof body?.clientName === "string";
  const isOrderStatusChange = body?.orderStatus !== undefined;

  if (isOrderStatusChange) {
    const normalized = String(body.orderStatus || "").trim().toLowerCase();
    if (!ALLOWED_ORDER_STATUSES.includes(normalized)) {
      return jsonError(
        "Order status must be processing, completed, or cancelled.",
        400
      );
    }
  }

  const { adminContext, errorResponse } = await requirePermission(
    "orders",
    isPaymentChange ? "approve" : "edit"
  );
  if (errorResponse) return errorResponse;

  if (isPaymentChange && (isClientEdit || isOrderStatusChange)) {
    const editCheck = await requirePermission("orders", "edit");
    if (editCheck.errorResponse) return editCheck.errorResponse;
  }

  try {
    const { id } = await params;

    const updatedOrder = await withTransaction(async (client) => {
      const ordRes = await client.query(
        "SELECT * FROM store_orders WHERE id = $1 FOR UPDATE",
        [id]
      );
      if (ordRes.rows.length === 0) {
        throw Object.assign(new Error("Order not found."), { status: 404 });
      }

      const current = ordRes.rows[0];
      let nextClientName = current.client_name;
      let nextPaymentStatus = Boolean(current.payment_status);
      let nextInventoryUpdated = Boolean(current.inventory_updated);
      let nextOrderStatus = current.order_status ?? null;

      if (typeof body?.clientName === "string") {
        nextClientName = body.clientName;
      }

      if (isOrderStatusChange) {
        nextOrderStatus = String(body.orderStatus).trim().toLowerCase();
      }

      if (typeof body?.paymentStatus === "boolean") {
        const isPaid = body.paymentStatus;

        // Only decrement stock the first time an order transitions to paid
        if (isPaid && !current.payment_status && !current.inventory_updated) {
          const itemsRes = await client.query(
            "SELECT * FROM store_order_items WHERE order_id = $1 ORDER BY id ASC",
            [id]
          );

          for (const item of itemsRes.rows) {
            if (!item.product_id && !item.variant_id) {
              continue; // Synthetic Hero promotional slide item without catalog product link
            }

            const variant = await lockVariantForOrderItem(client, item);
            if (!variant) {
              continue;
            }

            const qty = Number(item.qty || 0);
            const currentStock = Number(variant.stock || 0);
            if (currentStock < qty) {
              throw Object.assign(
                new Error(`${variant.product_title || item.product_name} does not have enough stock.`),
                { status: 409 }
              );
            }

            await client.query(
              "UPDATE product_variants SET stock = stock - $2 WHERE id = $1",
              [variant.id, qty]
            );
          }

          nextInventoryUpdated = true;
        }

        nextPaymentStatus = isPaid;
      }

      const updRes = await client.query(
        `UPDATE store_orders
         SET client_name = $2,
             payment_status = $3,
             inventory_updated = $4,
             order_status = $5
         WHERE id = $1
         RETURNING *`,
        [id, nextClientName, nextPaymentStatus, nextInventoryUpdated, nextOrderStatus]
      );

      const finalItems = await client.query(
        "SELECT * FROM store_order_items WHERE order_id = $1 ORDER BY id ASC",
        [id]
      );

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "orders",
        action: isPaymentChange ? "approve" : "edit",
        targetType: "store_order",
        targetId: id,
        targetLabel: nextClientName || id,
        previousValue: {
          clientName: current.client_name,
          paymentStatus: Boolean(current.payment_status),
          orderStatus: current.order_status ?? (current.payment_status ? "completed" : "processing"),
        },
        newValue: {
          clientName: nextClientName,
          paymentStatus: nextPaymentStatus,
          orderStatus: nextOrderStatus ?? (nextPaymentStatus ? "completed" : "processing"),
        },
      });

      return mapOrderRow(updRes.rows[0], finalItems.rows);
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("PATCH /api/admin/orders/[id] error:", error.message);
    return jsonError(
      error.message || "Failed to update order.",
      error.status || 500
    );
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "orders",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rows } = await query(
      "DELETE FROM store_orders WHERE id = $1 RETURNING id, client_name",
      [id]
    );
    if (rows.length === 0) return jsonError("Order not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "orders",
      action: "delete",
      targetType: "store_order",
      targetId: rows[0].id,
      targetLabel: rows[0].client_name || rows[0].id,
      previousValue: { clientName: rows[0].client_name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/orders/[id] error:", error.message);
    return jsonError("Failed to delete order.", 500);
  }
}
