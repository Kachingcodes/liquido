import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await query(
      `SELECT id, name, fees, active
       FROM delivery_fees
       WHERE active = TRUE
       ORDER BY name ASC`
    );

    const deliveryFees = rows.map((r) => ({
      id: r.id,
      name: r.name,
      fees: Number(r.fees),
      active: Boolean(r.active),
    }));

    return NextResponse.json({ deliveryFees });
  } catch (error) {
    console.error("GET /api/delivery-fees error:", error.message);
    return jsonError("Failed to fetch delivery fees", 500);
  }
}
