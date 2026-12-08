import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError, mapInquiryRow } from "@/lib/api-helpers";

export async function POST(request) {
  try {
    const body = await request.json();
    const type = body?.type === "FAQ" ? "FAQ" : "ContactMsg";
    const name = String(body?.name || "").trim();
    const contact = String(body?.contact || "").trim();
    const social = String(body?.social || "").trim();
    const message = String(body?.message || "").trim();
    const question = String(body?.question || "").trim();
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (type === "FAQ" && !question) {
      return jsonError("Please enter your question.", 400);
    }
    if (type === "ContactMsg" && (!name || !contact || !message)) {
      return jsonError("Name, contact, and message are required.", 400);
    }

    const params = [type, name, contact, social, message, question];
    const { rows } = customId
      ? await query(
          `INSERT INTO inquiries
            (id, type, name, contact, social, message, question, answer, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, '', 'new')
           RETURNING *`,
          [customId, ...params]
        )
      : await query(
          `INSERT INTO inquiries
            (type, name, contact, social, message, question, answer, status)
           VALUES ($1, $2, $3, $4, $5, $6, '', 'new')
           RETURNING *`,
          params
        );

    return NextResponse.json(
      { inquiry: mapInquiryRow(rows[0]) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/inquiries error:", error.message);
    return jsonError("Unable to send inquiry.", 500);
  }
}
