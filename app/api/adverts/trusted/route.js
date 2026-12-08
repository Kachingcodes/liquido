import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await query(
      `SELECT id, public_id, secure_url, original_filename, created_at
       FROM trusted_adverts
       ORDER BY created_at ASC`
    );

    return NextResponse.json({
      images: rows.map((r) => ({
        id: r.id,
        publicId: r.public_id,
        secureUrl: r.secure_url,
        originalFilename: r.original_filename,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      })),
    });
  } catch (error) {
    console.error("GET /api/adverts/trusted error:", error.message);
    return jsonError("Failed to fetch trusted advert images.", 500);
  }
}
