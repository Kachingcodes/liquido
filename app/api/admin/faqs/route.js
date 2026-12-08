import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("configuration", "view");
  if (errorResponse) return errorResponse;

  try {
    const { rows } = await query(
      "SELECT id, question, answer, active, created_at FROM faqs ORDER BY created_at ASC"
    );
    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "create",
      targetType: "faq",
      targetId: rows[0].id,
      targetLabel: rows[0].question.slice(0, 80),
      previousValue: null,
      newValue: { question: rows[0].question, active: Boolean(rows[0].active) },
    });

    return NextResponse.json({
      faqs: rows.map((r) => ({
        id: r.id,
        question: r.question,
        answer: r.answer,
        active: Boolean(r.active),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/faqs error:", error.message);
    return jsonError("Failed to load FAQs.", 500);
  }
}

export async function POST(request) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "create"
  );
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const question = String(body?.question || "").trim();
    const answer = String(body?.answer || "").trim();
    const active = body?.active !== false;
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!question || !answer) {
      return jsonError("Question and answer are required.", 400);
    }

    const { rows } = customId
      ? await query(
          `INSERT INTO faqs (id, question, answer, active)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [customId, question, answer, active]
        )
      : await query(
          `INSERT INTO faqs (question, answer, active)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [question, answer, active]
        );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "create",
      targetType: "faq",
      targetId: rows[0].id,
      targetLabel: rows[0].question.slice(0, 80),
      previousValue: null,
      newValue: { question: rows[0].question, active: Boolean(rows[0].active) },
    });

    return NextResponse.json(
      {
        faq: {
          id: rows[0].id,
          question: rows[0].question,
          answer: rows[0].answer,
          active: Boolean(rows[0].active),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/faqs error:", error.message);
    return jsonError("Failed to create FAQ.", 500);
  }
}
