import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export async function POST(request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "manage"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id: categoryId } = await params;
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const active = body?.active !== false;

    if (!name) {
      return jsonError("Option name is required.", 400);
    }

    const catCheck = await query("SELECT id FROM categories WHERE id = $1 LIMIT 1", [
      categoryId,
    ]);
    if (catCheck.rows.length === 0) {
      return jsonError("Category not found.", 404);
    }

    const { rows } = await query(
      `INSERT INTO category_options (category_id, name, active, is_visible)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [categoryId, name, active, active]
    );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "manage",
      targetType: "category_option",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: { categoryId, name: rows[0].name, active: Boolean(rows[0].active) },
    });

    return NextResponse.json(
      {
        option: {
          id: rows[0].id,
          categoryId: rows[0].category_id,
          name: rows[0].name,
          active: Boolean(rows[0].active),
          isVisible: Boolean(rows[0].is_visible),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/categories/[id]/options error:", error.message);
    return jsonError("Failed to add option.", 500);
  }
}
