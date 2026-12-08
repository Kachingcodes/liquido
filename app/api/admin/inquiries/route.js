import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { jsonError, mapInquiryRow } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("inquiries", "view");
  if (errorResponse) return errorResponse;

  try {
    const { rows } = await query(
      "SELECT * FROM inquiries ORDER BY created_at DESC"
    );
    return NextResponse.json({
      inquiries: rows.map(mapInquiryRow),
    });
  } catch (error) {
    console.error("GET /api/admin/inquiries error:", error.message);
    return jsonError("Failed to load inquiries.", 500);
  }
}
