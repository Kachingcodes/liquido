import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set(["settings", "home_info", "about_info"]);

export async function GET(_request, { params }) {
  try {
    const { key } = await params;
    if (!ALLOWED_KEYS.has(key)) {
      return jsonError("Configuration key not found.", 404);
    }

    const { rows } = await query(
      `SELECT key, data, updated_at
       FROM site_config
       WHERE key = $1
       LIMIT 1`,
      [key]
    );

    return NextResponse.json({
      key,
      data: rows[0]?.data || {},
      updatedAt: rows[0]?.updated_at
        ? new Date(rows[0].updated_at).toISOString()
        : null,
    });
  } catch (error) {
    console.error("GET /api/store-info/[key] error:", error.message);
    return jsonError("Failed to fetch configuration.", 500);
  }
}
