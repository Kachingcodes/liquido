import { NextResponse } from "next/server";
import { fetchCategoriesWithOptions } from "@/lib/queries";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await fetchCategoriesWithOptions({ publicOnly: true });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/categories error:", error.message);
    return jsonError("Failed to fetch categories", 500);
  }
}
