import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, mapBulkOrderRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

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

    return NextResponse.json({ bulkOrder: mapBulkOrderRow(rows[0]) });
  } catch (error) {
    console.error("PATCH /api/admin/bulk-orders/[id] error:", error.message);
    return jsonError("Failed to update bulk order.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rowCount } = await query("DELETE FROM bulk_orders WHERE id = $1", [id]);
    if (rowCount === 0) return jsonError("Bulk order not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/bulk-orders/[id] error:", error.message);
    return jsonError("Failed to delete bulk order.", 500);
  }
}
