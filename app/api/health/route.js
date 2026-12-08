import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Verifies Neon PostgreSQL connectivity without exposing connection details.
 */
export async function GET() {
  try {
    const result = await query("SELECT NOW() AS db_time");
    const dbTime = result.rows[0]?.db_time ?? null;

    return NextResponse.json(
      {
        ok: true,
        dbTime,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Health check database error:", error.message);

    return NextResponse.json(
      {
        ok: false,
        error: "Database unavailable",
      },
      { status: 503 }
    );
  }
}
