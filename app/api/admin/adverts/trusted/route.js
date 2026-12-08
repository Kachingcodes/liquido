import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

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
    console.error("GET /api/admin/adverts/trusted error:", error.message);
    return jsonError("Failed to load trusted advert images.", 500);
  }
}

export async function POST(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const publicId = String(body?.publicId || "").trim();
    const secureUrl = String(body?.secureUrl || "").trim();
    const originalFilename = String(body?.originalFilename || "").trim();
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!publicId || !secureUrl) {
      return jsonError("publicId and secureUrl are required.", 400);
    }

    const { rows } = customId
      ? await query(
          `INSERT INTO trusted_adverts (id, public_id, secure_url, original_filename)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [customId, publicId, secureUrl, originalFilename]
        )
      : await query(
          `INSERT INTO trusted_adverts (public_id, secure_url, original_filename)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [publicId, secureUrl, originalFilename]
        );

    return NextResponse.json(
      {
        image: {
          id: rows[0].id,
          publicId: rows[0].public_id,
          secureUrl: rows[0].secure_url,
          originalFilename: rows[0].original_filename,
          createdAt: new Date(rows[0].created_at).toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/adverts/trusted error:", error.message);
    return jsonError("Failed to save trusted advert image.", 500);
  }
}

export async function DELETE(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return jsonError("Image id is required.", 400);

    const { rowCount } = await query("DELETE FROM trusted_adverts WHERE id = $1", [
      id,
    ]);
    if (rowCount === 0) return jsonError("Image not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/adverts/trusted error:", error.message);
    return jsonError("Failed to delete trusted advert image.", 500);
  }
}
