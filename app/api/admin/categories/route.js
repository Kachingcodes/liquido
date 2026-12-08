import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { requireAnyPermission, requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";
import { fetchCategoriesWithOptions } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAnyPermission([
    ["configuration", "view"],
    ["products", "view"],
    ["products", "create"],
    ["products", "edit"],
  ]);
  if (errorResponse) return errorResponse;

  try {
    const categories = await fetchCategoriesWithOptions({ publicOnly: false });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/admin/categories error:", error.message);
    return jsonError("Failed to load categories.", 500);
  }
}

export async function POST(request) {
  const { adminContext, errorResponse } = await requirePermission(
    "configuration",
    "create"
  );
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const active = body?.active !== false;
    const options = Array.isArray(body?.options) ? body.options : [];
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!name) {
      return jsonError("Category name is required.", 400);
    }

    for (const opt of options) {
      if (!String(opt?.name || "").trim()) {
        return jsonError("Every option must have a name.", 400);
      }
    }

    const created = await withTransaction(async (client) => {
      const catRes = customId
        ? await client.query(
            `INSERT INTO categories (id, name, active)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [customId, name, active]
          )
        : await client.query(
            `INSERT INTO categories (name, active)
             VALUES ($1, $2)
             RETURNING *`,
            [name, active]
          );

      const catRow = catRes.rows[0];
      const insertedOptions = [];

      for (const opt of options) {
        const optName = String(opt.name).trim();
        const optActive = opt.active !== false;
        const optRes = await client.query(
          `INSERT INTO category_options (category_id, name, active, is_visible)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [catRow.id, optName, optActive, optActive]
        );
        insertedOptions.push({
          id: optRes.rows[0].id,
          categoryId: catRow.id,
          name: optRes.rows[0].name,
          active: Boolean(optRes.rows[0].active),
          isVisible: Boolean(optRes.rows[0].is_visible),
        });
      }

      const createdCategory = {
        id: catRow.id,
        name: catRow.name,
        active: Boolean(catRow.active),
        options: insertedOptions,
      };

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "configuration",
        action: "create",
        targetType: "category",
        targetId: createdCategory.id,
        targetLabel: createdCategory.name,
        previousValue: null,
        newValue: {
          name: createdCategory.name,
          active: createdCategory.active,
          optionsCount: insertedOptions.length,
        },
      });

      return createdCategory;
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/categories error:", error.message);
    return jsonError("Failed to create category.", 500);
  }
}
