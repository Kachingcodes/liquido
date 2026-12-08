import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { jsonError, mapBulkOrderRow } from "@/lib/api-helpers";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();
    const email = String(body?.email || "").trim();
    const eventType = String(body?.eventType || "").trim();
    const eventDate = String(body?.eventDate || "").trim();
    const setupTime = String(body?.setupTime || "").trim();
    const location = String(body?.location || "").trim();
    const guests = String(body?.guests ?? "Not specified").trim() || "Not specified";
    const drinks = String(body?.drinks || "").trim();
    const chilledDrinks = Boolean(body?.chilledDrinks);
    const notes = String(body?.notes || "").trim();
    const customId =
      typeof body?.id === "string" && body.id.startsWith("test-")
        ? body.id
        : null;

    if (!name || !phone || !eventType || !eventDate || !location || !drinks) {
      return jsonError(
        "Name, phone, event type, event date, location, and drinks are required.",
        400
      );
    }

    const params = [
      name,
      phone,
      email,
      eventType,
      eventDate,
      setupTime,
      location,
      guests,
      drinks,
      chilledDrinks,
      notes,
    ];

    const { rows } = customId
      ? await query(
          `INSERT INTO bulk_orders
            (id, name, phone, email, event_type, event_date, setup_time, location,
             guests, drinks, chilled_drinks, notes, price, paid, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 0, FALSE, 'new')
           RETURNING *`,
          [customId, ...params]
        )
      : await query(
          `INSERT INTO bulk_orders
            (name, phone, email, event_type, event_date, setup_time, location,
             guests, drinks, chilled_drinks, notes, price, paid, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, FALSE, 'new')
           RETURNING *`,
          params
        );

    return NextResponse.json(
      { bulkOrder: mapBulkOrderRow(rows[0]) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/bulk-orders error:", error.message);
    return jsonError("Failed to submit bulk order.", 500);
  }
}
