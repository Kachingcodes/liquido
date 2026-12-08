import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError, mapTestimonialRow } from "@/lib/api-helpers";

export async function PATCH(request, { params }) {
  const body = await request.json();
  const isApprovalChange = typeof body?.approved === "boolean";
  const isVisibilityChange = typeof body?.isVisible === "boolean";

  const { adminContext, errorResponse } = await requirePermission(
    "testimonials",
    isApprovalChange ? "approve" : "manage"
  );
  if (errorResponse) return errorResponse;

  if (isApprovalChange && isVisibilityChange) {
    const visCheck = await requirePermission("testimonials", "manage");
    if (visCheck.errorResponse) return visCheck.errorResponse;
  }

  try {
    const { id } = await params;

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

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "testimonials",
      action: isApprovalChange ? "approve" : "manage",
      targetType: "testimonial",
      targetId: id,
      targetLabel: cur.name || cur.email || id,
      previousValue: {
        approved: Boolean(cur.approved),
        isVisible: Boolean(cur.is_visible),
      },
      newValue: {
        approved: Boolean(rows[0].approved),
        isVisible: Boolean(rows[0].is_visible),
      },
    });

    return NextResponse.json({
      testimonial: mapTestimonialRow(rows[0], { includeContact: true }),
    });
  } catch (error) {
    console.error("PATCH /api/admin/testimonials/[id] error:", error.message);
    return jsonError("Failed to update testimonial.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "testimonials",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { rows } = await query(
      "DELETE FROM testimonials WHERE id = $1 RETURNING id, name",
      [id]
    );
    if (rows.length === 0) return jsonError("Testimonial not found.", 404);

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "testimonials",
      action: "delete",
      targetType: "testimonial",
      targetId: rows[0].id,
      targetLabel: rows[0].name || rows[0].id,
      previousValue: { name: rows[0].name },
      newValue: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/testimonials/[id] error:", error.message);
    return jsonError("Failed to delete testimonial.", 500);
  }
}
