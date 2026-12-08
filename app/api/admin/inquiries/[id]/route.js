import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError, mapInquiryRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "inquiries",
    "edit"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    const status =
      body?.status === "read" || body?.status === "new" ? body.status : null;
    if (!status && body?.answer === undefined) {
      return jsonError("Invalid inquiry update payload.", 400);
    }

    const existing = await query("SELECT * FROM inquiries WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return jsonError("Inquiry not found.", 404);
    }
    const cur = existing.rows[0];
    const nextStatus = status || cur.status;
    const nextAnswer =
      typeof body?.answer === "string" ? body.answer : cur.answer;

    const { rows } = await query(
      `UPDATE inquiries
       SET status = $2, answer = $3
       WHERE id = $1
       RETURNING *`,
      [id, nextStatus, nextAnswer]
    );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "inquiries",
      action: "edit",
      targetType: "inquiry",
      targetId: id,
      targetLabel: cur.email || cur.name || id,
      previousValue: { status: cur.status },
      newValue: { status: nextStatus },
    });

    return NextResponse.json({ inquiry: mapInquiryRow(rows[0]) });
  } catch (error) {
    console.error("PATCH /api/admin/inquiries/[id] error:", error.message);
    return jsonError("Failed to update inquiry.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "inquiries",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rows } = await query(
      "DELETE FROM inquiries WHERE id = $1 RETURNING id, email, name",
      [id]
    );
    if (rows.length === 0) return jsonError("Inquiry not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "inquiries",
      action: "delete",
      targetType: "inquiry",
      targetId: rows[0].id,
      targetLabel: rows[0].email || rows[0].name || rows[0].id,
      previousValue: { email: rows[0].email, name: rows[0].name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/inquiries/[id] error:", error.message);
    return jsonError("Failed to delete inquiry.", 500);
  }
}
