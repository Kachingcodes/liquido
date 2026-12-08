import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError, mapBulkOrderRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const body = await request.json();
  const isApprovalChange =
    typeof body?.paid === "boolean" || typeof body?.status === "string";
  const isPriceEdit = body?.price !== undefined;

  const { adminContext, errorResponse } = await requirePermission(
    "bulk_orders",
    isApprovalChange ? "approve" : "edit"
  );
  if (errorResponse) return errorResponse;

  if (isApprovalChange && isPriceEdit) {
    const editCheck = await requirePermission("bulk_orders", "edit");
    if (editCheck.errorResponse) return editCheck.errorResponse;
  }

  try {
    const { id } = await params;

    const existing = await query("SELECT * FROM bulk_orders WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return jsonError("Bulk order not found.", 404);
    }

    const cur = existing.rows[0];
    const paid = typeof body?.paid === "boolean" ? body.paid : cur.paid;
    const status =
      typeof body?.status === "string" ? body.status.trim() : cur.status;
    let price = cur.price;
    if (body?.price !== undefined) {
      const parsed = Number(body.price);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return jsonError("Price must be a non-negative number.", 400);
      }
      price = parsed;
    }

    const { rows } = await query(
      `UPDATE bulk_orders
       SET paid = $2, price = $3, status = $4
       WHERE id = $1
       RETURNING *`,
      [id, paid, price, status]
    );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "bulk_orders",
      action: isApprovalChange ? "approve" : "edit",
      targetType: "bulk_order",
      targetId: id,
      targetLabel: cur.contact_person || cur.company_name || id,
      previousValue: {
        paid: Boolean(cur.paid),
        price: Number(cur.price),
        status: cur.status,
      },
      newValue: {
        paid: Boolean(rows[0].paid),
        price: Number(rows[0].price),
        status: rows[0].status,
      },
    });

    return NextResponse.json({ bulkOrder: mapBulkOrderRow(rows[0]) });
  } catch (error) {
    console.error("PATCH /api/admin/bulk-orders/[id] error:", error.message);
    return jsonError("Failed to update bulk order.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "bulk_orders",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rows } = await query(
      "DELETE FROM bulk_orders WHERE id = $1 RETURNING id, contact_person",
      [id]
    );
    if (rows.length === 0) return jsonError("Bulk order not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "bulk_orders",
      action: "delete",
      targetType: "bulk_order",
      targetId: rows[0].id,
      targetLabel: rows[0].contact_person || rows[0].id,
      previousValue: { contactPerson: rows[0].contact_person },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/bulk-orders/[id] error:", error.message);
    return jsonError("Failed to delete bulk order.", 500);
  }
}
