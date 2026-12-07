import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { getSql } from "@/lib/db";
import type { ComplaintStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Public lookup is deliberately limited to status, not free-text case details. */
export interface TrackedComplaint {
  trackingNumber: string;
  status: ComplaintStatus;
  dateFiled: string;
  updatedAt: string;
  barangayName: string;
}

const headers = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };
function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers });
}
function date(value: unknown): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "").slice(0, 10);
}

/**
 * The tracking number is a bearer secret. Use POST so it is not in URL logs or
 * browser history. Legacy sequential numbers and internal record IDs are never
 * accepted, even if a legacy value happens to resemble the new format.
 */
export async function POST(request: Request) {
  let number: unknown;
  try {
    const body: unknown = await request.json();
    number = body && typeof body === "object" && "number" in body ? body.number : undefined;
  } catch {
    return reply({ found: false, error: "Enter a tracking number." }, 400);
  }
  if (typeof number !== "string" || number.length > 100 || !/^[A-Za-z0-9\s-]+$/.test(number)) {
    return reply({ found: false, error: "Enter a valid tracking number." }, 400);
  }
  const normalized = number.toUpperCase().replace(/[\s-]/g, "");
  if (!/^BA\d{4}[A-F0-9]{32}$/.test(normalized)) {
    return reply({ found: false });
  }
  const canonical = `BA-${normalized.slice(2, 6)}-${normalized.slice(6)}`;
  try {
    const sql = getSql();
    if (!sql || !(await ensureDatabaseReady())) {
      return reply({ found: false, error: "Tracking is unavailable right now. Please try again later." }, 503);
    }
    const rows = await sql`
      SELECT c.tracking_number, c.status, c.date_filed, c.updated_at, b.name AS barangay_name
      FROM complaints c JOIN barangays b ON b.id = c.barangay_id
      WHERE c.tracking_number = ${canonical} AND c.public_tracking_enabled = TRUE
      LIMIT 1`;
    const row = rows[0];
    if (!row) return reply({ found: false });
    const complaint: TrackedComplaint = {
      trackingNumber: String(row.tracking_number),
      status: row.status as ComplaintStatus,
      dateFiled: date(row.date_filed),
      updatedAt: date(row.updated_at),
      barangayName: String(row.barangay_name),
    };
    return reply({ found: true, complaint });
  } catch {
    // Do not log bearer secrets or raw request bodies.
    return reply({ found: false, error: "Tracking is unavailable right now. Please try again later." }, 503);
  }
}
