import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { getSql } from "@/lib/db";
import type { AnyComplaintStatus } from "@/lib/types";
import { isValidAnyTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";
import { COMPLAINT_STATUSES } from "@/lib/types";
import { isKpTimelineEntry } from "@/lib/kp-privacy";
import { formatTimelineDate, manilaDayKey } from "@/lib/hearing-format";

export const dynamic = "force-dynamic";

/** Public lookup is deliberately limited to status, not free-text case details. */
export interface TrackedComplaint {
  trackingNumber: string;
  status: AnyComplaintStatus;
  dateFiled: string;
  updatedAt: string;
  barangayName: string;
  updates: Array<{ status: AnyComplaintStatus; date: string }>;
}

// Timeline descriptions, actors and other case details are never public.
// Public tracking reports the four current stages plus any historical value a
// stored timeline entry may still carry, so an older record is not blanked.
const publicStatuses = new Set<string>([
  ...COMPLAINT_STATUSES,
  "Assigned", "Hearing Scheduled", "Closed", "Rejected", "Reopened",
]);

const headers = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };
function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers });
}
function date(value: unknown): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "").slice(0, 10);
}

/**
 * The tracking number is a bearer secret. Use POST so it is not in the URL or
 * browser history. Current random numbers and the bounded legacy sequential
 * format are accepted, but a record is returned only when public tracking is
 * enabled for it. Internal record IDs are not accepted.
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
  const canonical = normalizeTrackingNumber(number);
  // Legacy numbers (`BA-2026-0001`) are still live records that a resident may
  // hold on paper, so they resolve here as well as current ones.
  if (!isValidAnyTrackingNumber(canonical)) {
    return reply({ found: false });
  }
  try {
    const sql = getSql();
    if (!sql || !(await ensureDatabaseReady())) {
      return reply({ found: false, error: "Tracking is unavailable right now. Please try again later." }, 503);
    }
    const rows = await sql`
      SELECT c.id, c.tracking_number, c.status, c.date_filed, c.updated_at, b.name AS barangay_name
      FROM complaints c JOIN barangays b ON b.id = c.barangay_id
      WHERE c.tracking_number = ${canonical} AND c.public_tracking_enabled = TRUE
      LIMIT 1`;
    const row = rows[0];
    if (!row) return reply({ found: false });
    // Only return known statuses and strictly formatted timestamps. Never return
    // free-text timeline titles, descriptions, actors, or internal IDs.
    const events = await sql`
      SELECT status, date, title, description, actor_role, staff_only FROM timeline_entries WHERE complaint_id = ${row.id}
      ORDER BY entry_order DESC, id DESC LIMIT 50`;
    const updates = events.flatMap((event) => {
      if (isKpTimelineEntry({
        title: String(event.title ?? ""),
        description: String(event.description ?? ""),
        actorRole: String(event.actor_role ?? ""),
        staffOnly: Boolean(event.staff_only),
      })) return [];
      const status = String(event.status) as AnyComplaintStatus;
      const date = String(event.date ?? "");
      if (!publicStatuses.has(status) || !/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?)?$/.test(date)) return [];
      // Keep the public and resident views on the same Philippine wall-clock
      // display, including for new zoned ISO timestamps.
      if (!manilaDayKey(date)) return [];
      return [{ status, date: formatTimelineDate(date).slice(0, 16) }];
    });
    const complaint: TrackedComplaint = {
      trackingNumber: String(row.tracking_number),
      status: row.status as AnyComplaintStatus,
      dateFiled: date(row.date_filed),
      updatedAt: date(row.updated_at),
      barangayName: String(row.barangay_name),
      updates,
    };
    return reply({ found: true, complaint });
  } catch {
    // Do not log bearer secrets or raw request bodies.
    return reply({ found: false, error: "Tracking is unavailable right now. Please try again later." }, 503);
  }
}
