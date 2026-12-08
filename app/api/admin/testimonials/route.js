import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { jsonError, mapTestimonialRow } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("testimonials", "view");
  if (errorResponse) return errorResponse;

  try {
    const { rows } = await query(
      "SELECT * FROM testimonials ORDER BY created_at DESC"
    );
    return NextResponse.json({
      testimonials: rows.map((r) =>
        mapTestimonialRow(r, { includeContact: true })
      ),
    });
  } catch (error) {
    console.error("GET /api/admin/testimonials error:", error.message);
    return jsonError("Failed to load testimonials.", 500);
  }
}
