import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { maySeeBarangay, requireStaff } from "@/lib/api-guard";
import type { ComplaintStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Every state a complaint can be moved to. An unknown string is refused. */
const STATUSES: ComplaintStatus[] = [
  "Submitted",
  "Under Review",
  "Assigned",
  "Hearing Scheduled",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];

interface UpdatePayload {
  action: "status" | "hearing";
  status?: string;
  remarks?: string;
  /** When a hearing is called: the notice's date and time, and its venue. */
  hearingAt?: string;
  hearingWhere?: string;
}

/**
 * Updates a complaint record: a status change, or calling a hearing.
 *
 * There was a third action, `assign`, which wrote a name into
 * `assigned_personnel_id`. It is gone with the button that sent it: nothing in
 * the product ever created a personnel record, so the dropdown it fed was empty
 * in a real deployment and the action could never be completed. A case still
 * reaches the Assigned stage through the status action — the stage is what the
 * register and the reports read; the name was never shown anywhere else.
 *
 * A hearing is its own action rather than just another status string, because
 * it records three things at once — the stage, when the parties must appear,
 * and where. A clerk who only changed the status to `Hearing Scheduled` left a
 * record that said a meeting was called and never said when, which is the one
 * thing both parties need.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

  const { id } = await params;
  let body: UpdatePayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (body.action !== "status" && body.action !== "hearing") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  if (body.action === "status" && !body.status) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }
  if (body.action === "status" && !STATUSES.includes(body.status as ComplaintStatus)) {
    return NextResponse.json(
      { error: `"${body.status}" is not a status this system records.` },
      { status: 400 }
    );
  }
  if (body.action === "hearing" && !body.hearingAt?.trim()) {
    return NextResponse.json(
      { error: "Set the date and time the parties are asked to appear." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        persisted: false,
        error: "This deployment cannot store records because no database is configured.",
      },
      { status: 503 }
    );
  }

  try {
    const sql = getSql()!;
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const today = new Date().toISOString().slice(0, 10);

    const existing = (await sql`
      SELECT tracking_number, barangay_id FROM complaints WHERE id = ${id}
    `) as Array<{ tracking_number: string; barangay_id: string }>;
    // Same rule as the detail page: an action on a complaint is only available
    // to the office responsible for it.
    if (existing.length > 0 && !maySeeBarangay(guarded.session, existing[0].barangay_id)) {
      return NextResponse.json(
        { ok: false, error: "This complaint belongs to another barangay." },
        { status: 403 }
      );
    }
    if (existing.length === 0) {
      return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    }

    const isHearing = body.action === "hearing";
    const status = isHearing ? "Hearing Scheduled" : body.status!;
    const when = isHearing ? body.hearingAt!.trim() : null;
    const where = isHearing ? body.hearingWhere?.trim() || "Barangay Hall" : null;
    const details = isHearing
      ? `Both parties are asked to appear on ${when} at ${where}.`
      : body.remarks ?? `Complaint status changed to ${status}.`;
    const rows = await sql`
      WITH changed AS (
        UPDATE complaints SET status = ${status}, updated_at = ${today},
          hearing_at = CASE WHEN ${isHearing} THEN ${when} ELSE hearing_at END,
          hearing_where = CASE WHEN ${isHearing} THEN ${where} ELSE hearing_where END
        WHERE id = ${id} AND (${guarded.session.role} = 'super_admin' OR barangay_id = ${guarded.session.barangayId ?? null})
        RETURNING id, tracking_number, resident_user_id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        SELECT ${`${id}-tl-${randomUUID()}`}, id, ${timestamp}, ${status},
          ${isHearing ? "Hearing scheduled" : `Status updated to ${status}`}, ${details},
          ${guarded.session.name}, ${guarded.session.role} FROM changed RETURNING id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${timestamp}, ${guarded.session.name}, ${guarded.session.role},
          ${isHearing ? "Schedule hearing" : "Update status"}, tracking_number, 'server', ${details}
        FROM changed RETURNING id
      ), notices AS (
        INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
        SELECT ${`ntf-${randomUUID()}`}, resident_user_id, 'Complaint updated',
          ${`Your complaint status is now ${status}.`}, ${timestamp}, FALSE, 'status', id
        FROM changed WHERE resident_user_id IS NOT NULL RETURNING id
      ) SELECT id FROM changed`;
    if (!rows.length) return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    return NextResponse.json({ ok: true, persisted: true, status, ...(isHearing ? { hearingAt: when, hearingWhere: where } : {}) });

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Complaint update failed:", error);
    return NextResponse.json(
      { ok: false, error: "The update could not be saved. Please try again." },
      { status: 500 }
    );
  }
}