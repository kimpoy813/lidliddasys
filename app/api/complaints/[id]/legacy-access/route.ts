import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff, maySeeBarangay } from "@/lib/api-guard";
import { getSql } from "@/lib/db";
import { generateTrackingNumber } from "@/lib/tracking";
import { manilaNaiveTimestamp } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

/**
 * Staff must verify identity outside the system before linking or reissuing.
 * A name or old tracking number alone is never treated as proof of ownership.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  let payload: { action?: string; email?: string; verified?: boolean; reason?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const reason = typeof payload.reason === "string" ? payload.reason.trim() : "";
  if (payload.verified !== true || reason.length < 10 || reason.length > 500 || !["link", "reissue"].includes(payload.action ?? "")) {
    return NextResponse.json({ ok: false, error: "Confirm the identity check and describe how it was performed (10–500 characters)." }, { status: 400 });
  }
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (payload.action === "link" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter the resident account email." }, { status: 400 });
  }
  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: false, error: "Database unavailable." }, { status: 503 });
  const { id } = await params;
  try {
    const existing = await sql`SELECT barangay_id FROM complaints WHERE id = ${id}`;
    if (!existing.length || !maySeeBarangay(guarded.session, String(existing[0].barangay_id))) {
      return NextResponse.json({ ok: false, error: "Complaint not found." }, { status: 404 });
    }
    const stamp = manilaNaiveTimestamp();
    if (payload.action === "link") {
      const rows = await sql`
        WITH changed AS (
          UPDATE complaints c SET resident_user_id = u.id
          FROM users u
          WHERE c.id = ${id} AND c.resident_user_id IS NULL AND u.role = 'resident' AND u.active = TRUE
            AND LOWER(u.email) = ${email}
            AND (${guarded.session.role} = 'super_admin' OR c.barangay_id = ${guarded.session.barangayId ?? null})
          RETURNING c.id, c.tracking_number, c.resident_user_id
        ), audit AS (
          INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
          SELECT ${`aud-${randomUUID()}`}, ${stamp}, ${guarded.session.name}, ${guarded.session.role},
            'Link resident account', tracking_number, 'server', ${reason} || ' Account: ' || resident_user_id
          FROM changed RETURNING id
        ), notice AS (
          INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
          SELECT ${`ntf-${randomUUID()}`}, resident_user_id, 'Complaint linked to your account',
            'A complaint has been linked to your account by staff.', ${stamp}, FALSE, 'system', id
          FROM changed RETURNING id
        ) SELECT id FROM changed`;
      if (!rows.length) return NextResponse.json({ ok: false, error: "The complaint is already linked, or the resident account was not found or is inactive." }, { status: 409 });
      return NextResponse.json({ ok: true, message: "Complaint linked to the resident account." }, { headers: { "Cache-Control": "no-store" } });
    }
    const number = generateTrackingNumber();
    // Rotating the bearer number changes only the identifier. Preserve the
    // existing record's public-tracking choice, especially for older records
    // that were intentionally kept private.
    const rows = await sql`
      WITH changed AS (
        UPDATE complaints SET previous_tracking_number = COALESCE(previous_tracking_number, tracking_number),
          tracking_number = ${number}
        WHERE id = ${id} AND (${guarded.session.role} = 'super_admin' OR barangay_id = ${guarded.session.barangayId ?? null})
        RETURNING id, tracking_number, previous_tracking_number
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${stamp}, ${guarded.session.name}, ${guarded.session.role},
          'Reissue tracking number', previous_tracking_number, 'server', ${reason}
        FROM changed RETURNING id
      ) SELECT id FROM changed`;
    if (!rows.length) return NextResponse.json({ ok: false, error: "Complaint not found." }, { status: 404 });
    return NextResponse.json({ ok: true, trackingNumber: number }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Complaint access update failed:", error);
    return NextResponse.json({ ok: false, error: "Could not update complaint access." }, { status: 500 });
  }
}
