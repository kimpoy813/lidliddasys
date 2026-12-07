import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/session-server";
import { requireComplaintAccess } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

/** A resident may respond only to the resolution of their own complaint. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  if (session.role !== "resident") return NextResponse.json({ ok: false, error: "Resident account required." }, { status: 403 });

  let status: unknown;
  try {
    ({ status } = await request.json());
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  // A resident confirms or reopens — the four-stage model calls both outcomes
  // "Resolved" and "In Progress" respectively.
  if (status !== "Resolved" && status !== "In Progress") {
    return NextResponse.json({ ok: false, error: "Choose to confirm or reopen the complaint." }, { status: 400 });
  }

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: false, error: "The database is unavailable." }, { status: 503 });
  const { id } = await params;
  const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  const today = new Date().toISOString().slice(0, 10);
  const confirmed = status === "Resolved";
  const description = confirmed
    ? "Complainant confirmed the resolution."
    : "Complainant reported that the issue persists after resolution.";
  // Spec §5: responding to a resolution is an action on an individual
  // complaint, so the tracking number must have been verified on this session.
  const access = await requireComplaintAccess(id);
  if ("response" in access) return access.response;

  // One statement makes the conditional transition and its timeline entry atomic.
  try {
    const rows = await sql`
      WITH changed AS (
        UPDATE complaints SET status = ${status}, updated_at = ${today}
        WHERE id = ${id} AND resident_user_id = ${session.userId} AND status = 'Resolved'
        RETURNING id, tracking_number, barangay_id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        SELECT ${randomUUID()}, id, ${timestamp}, ${status}, ${confirmed ? "Resolution confirmed" : "Complaint reopened"},
               ${description}, 'Resident', 'Resident' FROM changed
        RETURNING complaint_id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${randomUUID()}, ${timestamp}, 'Resident', 'Resident', ${confirmed ? "Confirm resolution" : "Reopen complaint"},
               tracking_number, 'server', ${description} FROM changed
        RETURNING id
      ), notices AS (
        INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
        SELECT ${`ntf-${randomUUID()}-`} || u.id, u.id, 'Resident response',
          ${confirmed ? "The resident confirmed the resolution." : "The resident reopened a complaint."},
          ${timestamp}, FALSE, 'feedback', c.id
        FROM changed c JOIN users u ON u.active = TRUE AND
          (u.role = 'super_admin' OR (u.role = 'barangay_admin' AND u.barangay_id = c.barangay_id))
        RETURNING id
      )
      SELECT id FROM changed`;
    if (!rows.length) {
      // Avoid revealing whether another account owns an id.
      return NextResponse.json({ ok: false, error: "This complaint is unavailable or no longer awaiting your response." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, persisted: true, status });
  } catch (error) {
    console.error("Resident resolution failed:", error);
    return NextResponse.json({ ok: false, error: "The response could not be saved. Please try again." }, { status: 500 });
  }
}
