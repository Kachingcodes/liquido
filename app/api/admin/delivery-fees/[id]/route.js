import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "edit"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const fees = Number(body?.fees);
    const active = body?.active !== false;

    if (!name || !Number.isFinite(fees) || fees < 0) {
      return jsonError("Location name and valid non-negative fee are required.", 400);
    }

    const { rows } = await query(
      `UPDATE delivery_fees
       SET name = $2, fees = $3, active = $4
       WHERE id = $1
       RETURNING *`,
      [id, name, fees, active]
    );
    if (rows.length === 0) return jsonError("Delivery fee not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "edit",
      targetType: "delivery_fee",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: {
        name: rows[0].name,
        fees: Number(rows[0].fees),
        active: Boolean(rows[0].active),
      },
    });

    return NextResponse.json({
      deliveryFee: {
        id: rows[0].id,
        name: rows[0].name,
        fees: Number(rows[0].fees),
        active: Boolean(rows[0].active),
      },
    });
  } catch (error) {
    if (error.code === "23505") {
      return jsonError("A delivery location with this name already exists.", 409);
    }
    console.error("PATCH /api/admin/delivery-fees/[id] error:", error.message);
    return jsonError("Failed to update delivery fee.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rows } = await query(
      "DELETE FROM delivery_fees WHERE id = $1 RETURNING id, name",
      [id]
    );
    if (rows.length === 0) return jsonError("Delivery fee not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "delete",
      targetType: "delivery_fee",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: { name: rows[0].name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/delivery-fees/[id] error:", error.message);
    return jsonError("Failed to delete delivery fee.", 500);
  }
}
