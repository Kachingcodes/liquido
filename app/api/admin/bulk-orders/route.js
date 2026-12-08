import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, mapBulkOrderRow } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { rows } = await query(
      "SELECT * FROM bulk_orders ORDER BY created_at DESC"
    );
    return NextResponse.json({
      bulkOrders: rows.map(mapBulkOrderRow),
    });
  } catch (error) {
    console.error("GET /api/admin/bulk-orders error:", error.message);
    return jsonError("Failed to load bulk orders.", 500);
  }
}
