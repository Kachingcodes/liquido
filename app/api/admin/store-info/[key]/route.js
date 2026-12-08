import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set(["settings", "home_info", "about_info"]);

export async function GET(_request, { params }) {
  const { errorResponse } = await requirePermission("configuration", "view");
  if (errorResponse) return errorResponse;

  try {
    const { key } = await params;
    if (!ALLOWED_KEYS.has(key)) {
      return jsonError("Configuration key not found.", 404);
    }

    const { rows } = await query(
      "SELECT key, data, updated_at FROM site_config WHERE key = $1 LIMIT 1",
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
    console.error("GET /api/admin/store-info/[key] error:", error.message);
    return jsonError("Failed to fetch configuration.", 500);
  }
}

export async function PUT(request, { params }) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "edit"
  );
  if (errorResponse) return errorResponse;

  try {
    const { key } = await params;
    if (!ALLOWED_KEYS.has(key)) {
      return jsonError("Configuration key not found.", 404);
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("Configuration payload must be a JSON object.", 400);
    }

    // Top-level JSONB merge (`||`) preserves sibling sections on shared documents like `home_info`.
    const { rows } = await query(
      `INSERT INTO site_config (key, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key)
       DO UPDATE SET
         data = COALESCE(site_config.data, '{}'::jsonb) || EXCLUDED.data,
         updated_at = NOW()
       RETURNING key, data, updated_at`,
      [key, JSON.stringify(body)]
    );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "edit",
      targetType: "site_config",
      targetId: key,
      targetLabel: `site_config:${key}`,
      previousValue: null,
      newValue: { updatedKeys: Object.keys(body) },
    });

    return NextResponse.json({
      key: rows[0].key,
      data: rows[0].data,
      updatedAt: new Date(rows[0].updated_at).toISOString(),
    });
  } catch (error) {
    console.error("PUT /api/admin/store-info/[key] error:", error.message);
    return jsonError("Failed to save configuration.", 500);
  }
}
