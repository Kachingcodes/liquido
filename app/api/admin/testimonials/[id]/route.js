import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, mapTestimonialRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await query("SELECT * FROM testimonials WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return jsonError("Testimonial not found.", 404);
    }

    const cur = existing.rows[0];
    const approved =
      typeof body?.approved === "boolean" ? body.approved : cur.approved;
    const isVisible =
      typeof body?.isVisible === "boolean" ? body.isVisible : cur.is_visible;

    const { rows } = await query(
      `UPDATE testimonials
       SET approved = $2, is_visible = $3
       WHERE id = $1
       RETURNING *`,
      [id, approved, isVisible]
    );

    return NextResponse.json({
      testimonial: mapTestimonialRow(rows[0], { includeContact: true }),
    });
  } catch (error) {
    console.error("PATCH /api/admin/testimonials/[id] error:", error.message);
    return jsonError("Failed to update testimonial.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rowCount } = await query("DELETE FROM testimonials WHERE id = $1", [id]);
    if (rowCount === 0) return jsonError("Testimonial not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/testimonials/[id] error:", error.message);
    return jsonError("Failed to delete testimonial.", 500);
  }
}
