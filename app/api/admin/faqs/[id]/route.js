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

    const existing = await query("SELECT * FROM faqs WHERE id = $1", [id]);
    if (existing.rows.length === 0) return jsonError("FAQ not found.", 404);
    const cur = existing.rows[0];

    const question =
      body?.question !== undefined ? String(body.question).trim() : cur.question;
    const answer =
      body?.answer !== undefined ? String(body.answer).trim() : cur.answer;
    const active =
      typeof body?.active === "boolean" ? body.active : cur.active;

    if (!question || !answer) {
      return jsonError("Question and answer are required.", 400);
    }

    const { rows } = await query(
      `UPDATE faqs
       SET question = $2, answer = $3, active = $4
       WHERE id = $1
       RETURNING *`,
      [id, question, answer, active]
    );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "edit",
      targetType: "faq",
      targetId: rows[0].id,
      targetLabel: rows[0].question.slice(0, 80),
      previousValue: { question: cur.question, active: Boolean(cur.active) },
      newValue: { question: rows[0].question, active: Boolean(rows[0].active) },
    });

    return NextResponse.json({
      faq: {
        id: rows[0].id,
        question: rows[0].question,
        answer: rows[0].answer,
        active: Boolean(rows[0].active),
      },
    });
  } catch (error) {
    console.error("PATCH /api/admin/faqs/[id] error:", error.message);
    return jsonError("Failed to update FAQ.", 500);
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
      "DELETE FROM faqs WHERE id = $1 RETURNING id, question",
      [id]
    );
    if (rows.length === 0) return jsonError("FAQ not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "delete",
      targetType: "faq",
      targetId: rows[0].id,
      targetLabel: rows[0].question.slice(0, 80),
      previousValue: { question: rows[0].question },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/faqs/[id] error:", error.message);
    return jsonError("Failed to delete FAQ.", 500);
  }
}
