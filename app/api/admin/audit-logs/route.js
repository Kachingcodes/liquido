import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";

function escapeCsv(value) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req) {
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") || "json").toLowerCase();

  const { errorResponse } = await requirePermission(
    "audit_logs",
    format === "csv" ? "export" : "view"
  );
  if (errorResponse) return errorResponse;

  try {
    const moduleFilter = (url.searchParams.get("module") || "").trim();
    const actionFilter = (url.searchParams.get("action") || "").trim();
    const search = (url.searchParams.get("search") || "").trim();
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      200,
      Math.max(1, Number.parseInt(url.searchParams.get("limit") || "50", 10) || 50)
    );
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (moduleFilter && moduleFilter !== "all") {
      params.push(moduleFilter);
      conditions.push(`module_key = $${params.length}`);
    }

    if (actionFilter && actionFilter !== "all") {
      params.push(actionFilter);
      conditions.push(`action = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(actor_email ILIKE $${idx} OR actor_name ILIKE $${idx} OR target_label ILIKE $${idx} OR target_type ILIKE $${idx} OR COALESCE(target_id, '') ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    if (format === "csv") {
      const csvRes = await query(
        `SELECT id, actor_email, actor_name, module_key, action, target_type, target_id, target_label, previous_value, new_value, created_at
         FROM admin_audit_logs
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT 2000`,
        params
      );

      const header = [
        "Timestamp",
        "Actor Email",
        "Actor Name",
        "Module",
        "Action",
        "Target Type",
        "Target ID",
        "Target Label",
        "Previous Value",
        "New Value",
      ].join(",");

      const lines = csvRes.rows.map((row) =>
        [
          escapeCsv(new Date(row.created_at).toISOString()),
          escapeCsv(row.actor_email),
          escapeCsv(row.actor_name),
          escapeCsv(row.module_key),
          escapeCsv(row.action),
          escapeCsv(row.target_type),
          escapeCsv(row.target_id || ""),
          escapeCsv(row.target_label || ""),
          escapeCsv(row.previous_value ? JSON.stringify(row.previous_value) : ""),
          escapeCsv(row.new_value ? JSON.stringify(row.new_value) : ""),
        ].join(",")
      );

      return new NextResponse([header, ...lines].join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="liquido-audit-logs-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM admin_audit_logs ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total ?? 0;

    const listParams = [...params, limit, offset];
    const rowsRes = await query(
      `SELECT id, actor_user_id, actor_email, actor_name, module_key, action, target_type, target_id, target_label, previous_value, new_value, created_at
       FROM admin_audit_logs
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return NextResponse.json({
      logs: rowsRes.rows.map((row) => ({
        id: row.id,
        actorUserId: row.actor_user_id,
        actorEmail: row.actor_email,
        actorName: row.actor_name || "",
        moduleKey: row.module_key,
        action: row.action,
        targetType: row.target_type,
        targetId: row.target_id,
        targetLabel: row.target_label || "",
        previousValue: row.previous_value || null,
        newValue: row.new_value || null,
        createdAt: row.created_at,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Failed to fetch admin audit logs:", error);
    return NextResponse.json(
      { error: "Failed to load audit logs." },
      { status: 500 }
    );
  }
}
