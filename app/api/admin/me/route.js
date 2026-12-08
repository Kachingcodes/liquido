import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const { adminContext, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    user: adminContext,
  });
}
