import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError, mapTestimonialRow } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await query(
      `SELECT id, name, rating, review, approved, is_visible, created_at
       FROM testimonials
       WHERE approved = TRUE AND is_visible = TRUE
       ORDER BY created_at DESC`
    );

    return NextResponse.json({
      testimonials: rows.map((r) =>
        mapTestimonialRow(r, { includeContact: false })
      ),
    });
  } catch (error) {
    console.error("GET /api/testimonials error:", error.message);
    return jsonError("Failed to fetch testimonials", 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();
    const email = String(body?.email || "").trim();
    const rating = Number.parseInt(body?.rating, 10);
    const review = String(body?.review || "").trim();
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!name || !phone || !review || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return jsonError("Name, phone, rating (1-5), and review are required.", 400);
    }

    const { rows } = customId
      ? await query(
          `INSERT INTO testimonials (id, name, phone, email, rating, review, approved, is_visible)
           VALUES ($1, $2, $3, $4, $5, $6, FALSE, FALSE)
           RETURNING *`,
          [customId, name, phone, email, rating, review]
        )
      : await query(
          `INSERT INTO testimonials (name, phone, email, rating, review, approved, is_visible)
           VALUES ($1, $2, $3, $4, $5, FALSE, FALSE)
           RETURNING *`,
          [name, phone, email, rating, review]
        );

    return NextResponse.json(
      { testimonial: mapTestimonialRow(rows[0], { includeContact: false }) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/testimonials error:", error.message);
    return jsonError("Unable to submit review.", 500);
  }
}
