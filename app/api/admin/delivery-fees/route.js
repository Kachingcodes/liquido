import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requirePermission("configuration", "view");
  if (errorResponse) return errorResponse;

  try {
    const { rows } = await query(
      "SELECT id, name, fees, active, created_at FROM delivery_fees ORDER BY name ASC"
    );
    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "create",
      targetType: "delivery_fee",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: {
        name: rows[0].name,
        fees: Number(rows[0].fees),
        active: Boolean(rows[0].active),
      },
    });

    return NextResponse.json({
      deliveryFees: rows.map((r) => ({
        id: r.id,
        name: r.name,
        fees: Number(r.fees),
        active: Boolean(r.active),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/delivery-fees error:", error.message);
    return jsonError("Failed to load delivery fees.", 500);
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
    const fees = Number(body?.fees);
    const active = body?.active !== false;
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!name || !Number.isFinite(fees) || fees < 0) {
      return jsonError("Location name and valid non-negative fee are required.", 400);
    }

    const { rows } = customId
      ? await query(
          `INSERT INTO delivery_fees (id, name, fees, active)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [customId, name, fees, active]
        )
      : await query(
          `INSERT INTO delivery_fees (name, fees, active)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [name, fees, active]
        );

    await recordAuditLog(null, {
      actor: adminContext,
      moduleKey: "configuration",
      action: "create",
      targetType: "delivery_fee",
      targetId: rows[0].id,
      targetLabel: rows[0].name,
      previousValue: null,
      newValue: {
        name: rows[0].name,
        fees: Number(rows[0].fees),
        active: Boolean(rows[0].active),
      },
    });

    return NextResponse.json(
      {
        deliveryFee: {
          id: rows[0].id,
          name: rows[0].name,
          fees: Number(rows[0].fees),
          active: Boolean(rows[0].active),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "23505") {
      return jsonError("A delivery location with this name already exists.", 409);
    }
    console.error("POST /api/admin/delivery-fees error:", error.message);
    return jsonError("Failed to create delivery fee.", 500);
  }
}
