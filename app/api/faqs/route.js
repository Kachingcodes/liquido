import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await query(
      `SELECT id, question, answer, active
       FROM faqs
       WHERE active = TRUE
       ORDER BY created_at ASC`
    );

    return NextResponse.json({
      faqs: rows.map((r) => ({
        id: r.id,
        question: r.question,
        answer: r.answer,
        active: Boolean(r.active),
      })),
    });
  } catch (error) {
    console.error("GET /api/faqs error:", error.message);
    return jsonError("Failed to fetch FAQs", 500);
  }
}
