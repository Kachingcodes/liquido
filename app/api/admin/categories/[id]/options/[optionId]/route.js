import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "manage"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id: categoryId, optionId } = await params;
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const active = body?.active !== false;

    if (!name) {
      return jsonError("Option name is required.", 400);
    }

    const { rows } = await query(
      `UPDATE category_options
       SET name = $3, active = $4, is_visible = $4
       WHERE id = $1 AND category_id = $2
       RETURNING *`,
      [optionId, categoryId, name, active]
    );

    if (rows.length === 0) return jsonError("Option not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "manage",
      targetType: "category_option",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: { name: rows[0].name, active: Boolean(rows[0].active) },
    });

    return NextResponse.json({
      option: {
        id: rows[0].id,
        categoryId: rows[0].category_id,
        name: rows[0].name,
        active: Boolean(rows[0].active),
        isVisible: Boolean(rows[0].is_visible),
      },
    });
  } catch (error) {
    console.error("PATCH /api/admin/categories/[id]/options/[optionId] error:", error.message);
    return jsonError("Failed to update option.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id: categoryId, optionId } = await params;
    const { rows } = await query(
      "DELETE FROM category_options WHERE id = $1 AND category_id = $2 RETURNING id, name",
      [optionId, categoryId]
    );
    if (rows.length === 0) return jsonError("Option not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "delete",
      targetType: "category_option",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: { name: rows[0].name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/categories/[id]/options/[optionId] error:", error.message);
    return jsonError("Failed to delete option.", 500);
  }
}
