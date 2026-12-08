import { NextResponse } from "next/server";
import { fetchProductsWithVariants } from "@/lib/queries";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await fetchProductsWithVariants({ visibleOnly: true });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/products error:", error.message);
    return jsonError("Failed to fetch products", 500);
  }
}
