import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import {
  jsonError,
  mapBulkOrderRow,
  mapInquiryRow,
  mapTestimonialRow,
} from "@/lib/api-helpers";
import {
  fetchOrdersWithItems,
  fetchProductsWithVariants,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("dashboard", "view");
  if (errorResponse) return errorResponse;

  try {
    const [orders, products, bulkRes, inqRes, testRes] = await Promise.all([
      fetchOrdersWithItems(),
      fetchProductsWithVariants({ visibleOnly: false }),
      query("SELECT * FROM bulk_orders ORDER BY created_at DESC"),
      query("SELECT * FROM inquiries ORDER BY created_at DESC"),
      query("SELECT * FROM testimonials ORDER BY created_at DESC"),
    ]);

    return NextResponse.json({
      orders,
      products,
      bulkOrders: bulkRes.rows.map(mapBulkOrderRow),
      inquiries: inqRes.rows.map(mapInquiryRow),
      testimonials: testRes.rows.map((r) =>
        mapTestimonialRow(r, { includeContact: true })
      ),
    });
  } catch (error) {
    console.error("GET /api/admin/dashboard error:", error.message);
    return jsonError("Failed to load dashboard data.", 500);
  }
}
