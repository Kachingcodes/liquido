import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { fetchOrdersWithItems } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const orders = await fetchOrdersWithItems();
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/admin/orders error:", error.message);
    return jsonError("Failed to load orders.", 500);
  }
}
