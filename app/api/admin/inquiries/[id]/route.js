import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, mapInquiryRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAdmin();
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

    return NextResponse.json({ inquiry: mapInquiryRow(rows[0]) });
  } catch (error) {
    console.error("PATCH /api/admin/inquiries/[id] error:", error.message);
    return jsonError("Failed to update inquiry.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rowCount } = await query("DELETE FROM inquiries WHERE id = $1", [id]);
    if (rowCount === 0) return jsonError("Inquiry not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/inquiries/[id] error:", error.message);
    return jsonError("Failed to delete inquiry.", 500);
  }
}
