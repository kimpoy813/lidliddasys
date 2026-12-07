import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/session-server";
import {
  findHearingConflict,
  getHearingById,
  getHearingsForComplaint,
  newHearingId,
} from "@/lib/hearings";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

function deny(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status, headers: NO_STORE });
}

/**
 * The complaint this request may touch, or a response to return.
 *
 * Same three independent conditions as the rest of the case pages: an
 * authenticated staff account, the office that owns the record, and a verified
 * tracking number on this session. A hearing notice carries the names of the
 * people summoned, so scheduling one is exactly the kind of action spec §5
 * requires verification for.
 */
async function guard(complaintId: string) {
  const session = await getSession();
  if (!session) return { response: deny(401, "Sign in required.") } as const;
  if (session.role === "resident") {
    return { response: deny(403, "Only barangay staff schedule hearings.") } as const;
  }

  const sql = getSql();
  if (!sql) return { response: deny(503, "The database is unavailable.") } as const;

  const rows = (await sql.query(
    `SELECT id, barangay_id, tracking_number, status FROM complaints WHERE id = $1`,
    [complaintId]
  )) as Array<{ id: string; barangay_id: string; tracking_number: string; status: string }>;
  const complaint = rows[0];
  // The same body for "does not exist" and "belongs to another barangay", so a
  // probe cannot enumerate records by watching the error text.
  if (!complaint) return { response: deny(404, "This complaint is unavailable.") } as const;
  if (session.role === "barangay_admin" && complaint.barangay_id !== session.barangayId) {
    return { response: deny(404, "This complaint is unavailable.") } as const;
  }

  const { requireComplaintAccess } = await import("@/lib/api-guard");
  const access = await requireComplaintAccess(complaintId);
  if ("response" in access) return { response: access.response } as const;

  return { sql, session, complaint, timestamp: nowTimestamp() } as const;
}

function nowTimestamp() {
  return new Date().toISOString().slice(0, 16).replace("T", " ");
}

/** GET: the hearing list for one complaint (the case page's history). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return deny(401, "Sign in required.");
  if (session.role === "resident") {
    // A resident sees hearings through the tracking timeline, which is already
    // gated; this endpoint is the staff working view.
    return deny(403, "Staff account required.");
  }
  const { requireComplaintAccess } = await import("@/lib/api-guard");
  const access = await requireComplaintAccess(id);
  if ("response" in access) return access.response;

  const hearings = await getHearingsForComplaint(id);
  // The resident-facing tracking view shows the next hearing without the
  // internal remarks, so the venue and purpose are separated from them here.
  return NextResponse.json({ ok: true, hearings }, { headers: NO_STORE });
}

interface Body {
  action?: "schedule" | "reschedule" | "conduct" | "cancel" | "update";
  hearingId?: string;
  hearingAt?: string;
  durationMinutes?: number;
  venue?: string;
  purpose?: string;
  attendees?: string;
  remarks?: string;
  outcome?: string;
  attendanceNote?: string;
  cancellationReason?: string;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return deny(400, "Invalid request body.");
  }

  const context = await guard(id);
  if ("response" in context) return context.response;
  const { sql, session, complaint, timestamp } = context;

  const action = body.action ?? "schedule";
  const today = new Date().toISOString().slice(0, 10);

  try {
    if (action === "schedule" || action === "reschedule") {
      const when = parseWhen(body.hearingAt);
      if (!when) {
        return deny(400, "Choose a date and a time for the hearing.");
      }
      // A hearing in the past cannot be attended, only recorded — and recording
      // a hearing is what "conduct" is for.
      if (when.getTime() < Date.now() - 60_000) {
        return deny(400, "A hearing cannot be scheduled in the past.");
      }
      const duration = clampDuration(body.durationMinutes);
      const venue = clean(body.venue) || "Barangay Hall";
      const purpose = clean(body.purpose);
      if (!purpose) return deny(400, "State the purpose of the hearing.");
      if (purpose.length > 160) return deny(400, "Keep the purpose under 160 characters.");

      let previous: Awaited<ReturnType<typeof getHearingById>>;
      if (action === "reschedule") {
        if (!body.hearingId) return deny(400, "Choose the hearing to reschedule.");
        previous = await getHearingById(body.hearingId);
        if (!previous || previous.complaintId !== id) {
          return deny(404, "That hearing is not on this complaint.");
        }
        if (previous.status === "Conducted") {
          return deny(409, "A hearing that already happened cannot be rescheduled. Schedule an additional hearing instead.");
        }
        if (previous.status === "Cancelled") {
          return deny(409, "A cancelled hearing cannot be rescheduled. Schedule a new hearing instead.");
        }
      }

      // Conflict check on the new slot, ignoring the hearing being moved.
      const conflict = await findHearingConflict({
        barangayId: complaint.barangay_id,
        start: when,
        durationMinutes: duration,
        ignoreId: action === "reschedule" ? body.hearingId : undefined,
      });
      if (conflict) {
        return deny(
          409,
          `That slot clashes with "${conflict.purpose}" at ${formatForPeople(conflict.hearingAt)}. Choose another time.`
        );
      }

      const hearingId = newHearingId();
      const whenHuman = formatForPeople(when.toISOString());
      const nextStatus =
        complaint.status === "Submitted" || complaint.status === "Under Review"
          ? "In Progress"
          : complaint.status;

      // One statement, because the Neon HTTP driver has no session to hold a
      // BEGIN across round trips. The CTE chain is the transaction: if the
      // timeline or audit insert fails, nothing is written.
      await sql`
        WITH created AS (
          INSERT INTO hearings (
            id, complaint_id, barangay_id, status, hearing_at, duration_minutes,
            venue, purpose, attendees, remarks, rescheduled_from_id, created_by
          ) VALUES (
            ${hearingId}, ${id}, ${complaint.barangay_id}, 'Scheduled', ${when.toISOString()},
            ${duration}, ${venue}, ${purpose}, ${clean(body.attendees) || null},
            ${clean(body.remarks) || null},
            ${action === "reschedule" ? (body.hearingId ?? null) : null},
            ${session.userId}
          ) RETURNING id, complaint_id
        ), moved AS (
          UPDATE hearings
             SET status = 'Rescheduled',
                 remarks = ${`Rescheduled to ${whenHuman}. ${clean(body.remarks) || ""}`.trim()},
                 updated_at = NOW()
           WHERE ${action === "reschedule" ? (body.hearingId ?? "") : ""} <> '' AND id = ${body.hearingId ?? null}
          RETURNING id
        ), timeline AS (
          INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
          SELECT ${randomUUID()}, complaint_id, ${timestamp}, ${nextStatus},
                 ${action === "reschedule" ? "Hearing rescheduled" : "Hearing scheduled"},
                 ${`${whenHuman} at ${venue}. ${purpose}`},
                 ${session.name}, 'Staff'
          FROM created RETURNING id
        ), audit AS (
          INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
          SELECT ${randomUUID()}, ${timestamp}, ${session.name}, ${session.role},
                 ${action === "reschedule" ? "Reschedule hearing" : "Schedule hearing"},
                 ${complaint.tracking_number}, 'server', ${`${whenHuman} at ${venue}`}
          FROM created RETURNING id
        ), notices AS (
          INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
          SELECT ${`ntf-${randomUUID()}-`} || u.id, u.id,
                 ${action === "reschedule" ? "Hearing rescheduled" : "Hearing scheduled"},
                 ${`${complaint.tracking_number}: ${whenHuman} at ${venue}.`},
                 ${timestamp}, FALSE, 'hearing', c.complaint_id
          FROM created c
          JOIN users u ON u.active = TRUE
            AND (u.role = 'super_admin'
              OR (u.role = 'barangay_admin' AND u.barangay_id = ${complaint.barangay_id})
              OR (u.role = 'resident' AND u.id IN (
                SELECT resident_user_id FROM complaints
                WHERE id = ${id} AND resident_user_id IS NOT NULL)))
          RETURNING id
        ), headline AS (
          UPDATE complaints
             SET status = ${nextStatus}, hearing_at = ${humanWhen(when)},
                 hearing_where = ${venue}, updated_at = ${today}
           WHERE id = ${id}
          RETURNING id
        )
        SELECT id FROM created`;

      return NextResponse.json({ ok: true, hearingId, status: "Scheduled" }, { headers: NO_STORE });
    }

    // Everything below operates on an existing hearing.
    if (!body.hearingId) return deny(400, "Choose a hearing.");
    const hearing = await getHearingById(body.hearingId);
    if (!hearing || hearing.complaintId !== id) {
      return deny(404, "That hearing is not on this complaint.");
    }

    if (action === "conduct") {
      if (hearing.status === "Cancelled") {
        return deny(409, "A cancelled hearing cannot be marked as conducted.");
      }
      if (hearing.status === "Conducted") {
        return deny(409, "That hearing is already recorded as conducted.");
      }
      const outcome = clean(body.outcome);
      if (!outcome) return deny(400, "Record what happened at the hearing.");

      await sql`
        WITH conducted AS (
          UPDATE hearings
             SET status = 'Conducted', outcome = ${outcome},
                 attendance_note = ${clean(body.attendanceNote) || null},
                 remarks = ${clean(body.remarks) || null}, updated_at = NOW()
           WHERE id = ${body.hearingId}
          RETURNING id, complaint_id
        ), timeline AS (
          INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
          SELECT ${randomUUID()}, complaint_id, ${timestamp}, ${asComplaintStatus(complaint.status)},
                 'Hearing conducted', ${outcome}, ${session.name}, 'Staff'
          FROM conducted RETURNING id
        ), audit AS (
          INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
          SELECT ${randomUUID()}, ${timestamp}, ${session.name}, ${session.role},
                 'Record hearing outcome', ${complaint.tracking_number}, 'server', ${outcome}
          FROM conducted RETURNING id
        )
        SELECT id FROM conducted`;

      return NextResponse.json({ ok: true, status: "Conducted" }, { headers: NO_STORE });
    }

    if (action === "cancel") {
      if (hearing.status === "Conducted") {
        return deny(409, "A hearing that already happened cannot be cancelled.");
      }
      if (hearing.status === "Cancelled") {
        return deny(409, "That hearing is already cancelled.");
      }
      const reason = clean(body.cancellationReason);
      if (!reason) return deny(400, "Give a reason for cancelling the hearing.");

      await sql`
        WITH cancelled AS (
          UPDATE hearings
             SET status = 'Cancelled', cancellation_reason = ${reason}, updated_at = NOW()
           WHERE id = ${body.hearingId}
          RETURNING id, complaint_id
        ), timeline AS (
          INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
          SELECT ${randomUUID()}, complaint_id, ${timestamp}, ${asComplaintStatus(complaint.status)},
                 'Hearing cancelled', ${reason}, ${session.name}, 'Staff'
          FROM cancelled RETURNING id
        ), audit AS (
          INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
          SELECT ${randomUUID()}, ${timestamp}, ${session.name}, ${session.role},
                 'Cancel hearing', ${complaint.tracking_number}, 'server', ${reason}
          FROM cancelled RETURNING id
        )
        SELECT id FROM cancelled`;

      // Clear the headline date only when no live hearing remains, so the
      // register does not keep advertising a hearing that was called off.
      const remaining = (await sql.query(
        `SELECT COUNT(*)::int AS n FROM hearings
          WHERE complaint_id = $1 AND status IN ('Scheduled','Rescheduled')`,
        [id]
      )) as Array<{ n: number }>;
      if (!Number(remaining[0]?.n)) {
        await sql`UPDATE complaints SET hearing_at = NULL, hearing_where = NULL, updated_at = ${today} WHERE id = ${id}`;
      }

      return NextResponse.json({ ok: true, status: "Cancelled" }, { headers: NO_STORE });
    }

    if (action === "update") {
      // Notes on a live hearing, without changing its status or its slot.
      await sql`
        UPDATE hearings
           SET purpose = ${clean(body.purpose) || hearing.purpose},
               venue = ${clean(body.venue) || hearing.venue},
               attendees = ${clean(body.attendees) || null},
               remarks = ${clean(body.remarks) || null},
               updated_at = NOW()
         WHERE id = ${body.hearingId}`;
      await sql`
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        VALUES (
          ${randomUUID()}, ${timestamp}, ${session.name}, ${session.role},
          'Edit hearing details', ${complaint.tracking_number}, 'server',
          ${`${clean(body.venue) || hearing.venue} · ${clean(body.purpose) || hearing.purpose}`}
        )`;
      return NextResponse.json({ ok: true }, { headers: NO_STORE });
    }

    return deny(400, "Unknown hearing action.");
  } catch (error) {
    console.error("Hearing action failed:", error);
    return deny(500, "The hearing could not be saved. Please try again.");
  }
}

function asComplaintStatus(status: string) {
  // The timeline row records the complaint's stage at the time, not the hearing
  // status, so the case history stays a stage-by-stage story.
  return ["Submitted", "Under Review", "In Progress", "Resolved"].includes(status)
    ? status
    : "In Progress";
}

function clean(value?: string) {
  return (value ?? "").trim();
}

function clampDuration(value?: number) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes) || minutes <= 0) return 60;
  // A hearing is a slot, not a whole day: 15 minutes to four hours.
  return Math.min(240, Math.max(15, Math.round(minutes)));
}

function parseWhen(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** "12 December 2026, 9:00 AM" — the form a clerk reads aloud. */
function formatForPeople(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** The compact form stored on the complaint row: "2026-12-12 09:00". */
function humanWhen(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour").replace("24", "00")}:${get("minute")}`;
}


