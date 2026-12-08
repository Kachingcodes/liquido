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
    const active = body?.active !== false;

    if (!name) {
      return jsonError("Category name is required.", 400);
    }

    const { rows } = await query(
      `UPDATE categories
       SET name = $2, active = $3
       WHERE id = $1
       RETURNING *`,
      [id, name, active]
    );
    if (rows.length === 0) return jsonError("Category not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "edit",
      targetType: "category",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: { name: rows[0].name, active: Boolean(rows[0].active) },
    });

    return NextResponse.json({
      category: {
        id: rows[0].id,
        name: rows[0].name,
        active: Boolean(rows[0].active),
      },
    });
  } catch (error) {
    console.error("PATCH /api/admin/categories/[id] error:", error.message);
    return jsonError("Failed to update category.", 500);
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
      "DELETE FROM categories WHERE id = $1 RETURNING id, name",
      [id]
    );
    if (rows.length === 0) return jsonError("Category not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "delete",
      targetType: "category",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: { name: rows[0].name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/categories/[id] error:", error.message);
    return jsonError("Failed to delete category.", 500);
  }
}
