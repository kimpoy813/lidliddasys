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
  action: "assign" | "status" | "hearing";
  personnelId?: string;
  personnelName?: string;
  status?: string;
  remarks?: string;
  /** When a hearing is called: the notice's date and time, and its venue. */
  hearingAt?: string;
  hearingWhere?: string;
}

/**
 * Updates a complaint record: personnel assignment, a status change, or calling
 * a hearing.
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

  if (
    body.action !== "assign" &&
    body.action !== "status" &&
    body.action !== "hearing"
  ) {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  if (body.action === "assign" && (!body.personnelId || !body.personnelName)) {
    return NextResponse.json({ error: "Personnel is required" }, { status: 400 });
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
    const tracking = existing[0].tracking_number;

    if (body.action === "assign") {
      if (!body.personnelId || !body.personnelName) {
        return NextResponse.json({ error: "Personnel is required" }, { status: 400 });
      }
      await sql`
        UPDATE complaints
        SET assigned_personnel_id = ${body.personnelId},
            assigned_to = ${body.personnelName},
            status = 'Assigned',
            updated_at = ${today}
        WHERE id = ${id}`;
      await sql`
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        VALUES (
          ${`${id}-tl-${Date.now().toString(36)}`}, ${id}, ${timestamp}, 'Assigned',
          'Personnel assigned', ${`Assigned to ${body.personnelName}.`},
          'Barangay Administrator', 'Barangay Administrator'
        )`;
      await sql`
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        VALUES (
          ${`aud-${Date.now().toString(36)}`}, ${timestamp}, 'Barangay Administrator',
          'Barangay Administrator', 'Assign personnel', ${tracking}, 'server',
          ${`Assigned to ${body.personnelName}`}
        )`;
      return NextResponse.json({ ok: true, persisted: true, status: "Assigned" });
    }

    if (body.action === "hearing") {
      const when = body.hearingAt!.trim();
      const where = body.hearingWhere?.trim() || "Barangay Hall";
      await sql`
        UPDATE complaints
        SET status = 'Hearing Scheduled',
            hearing_at = ${when},
            hearing_where = ${where},
            updated_at = ${today}
        WHERE id = ${id}`;
      await sql`
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        VALUES (
          ${`${id}-tl-${Date.now().toString(36)}`}, ${id}, ${timestamp}, 'Hearing Scheduled',
          'Hearing scheduled',
          ${`Both parties are asked to appear on ${when} at ${where}.`},
          'Barangay Administrator', 'Barangay Administrator'
        )`;
      await sql`
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        VALUES (
          ${`aud-${Date.now().toString(36)}`}, ${timestamp}, 'Barangay Administrator',
          'Barangay Administrator', 'Schedule hearing', ${tracking}, 'server',
          ${`Hearing on ${when} at ${where}`}
        )`;
      return NextResponse.json({
        ok: true,
        persisted: true,
        status: "Hearing Scheduled",
        hearingAt: when,
        hearingWhere: where,
      });
    }

    if (body.action === "status") {
      if (!body.status) {
        return NextResponse.json({ error: "Status is required" }, { status: 400 });
      }
      await sql`
        UPDATE complaints SET status = ${body.status}, updated_at = ${today}
        WHERE id = ${id}`;
      await sql`
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        VALUES (
          ${`${id}-tl-${Date.now().toString(36)}`}, ${id}, ${timestamp}, ${body.status},
          ${`Status updated to ${body.status}`},
          ${body.remarks ?? `Complaint status changed to ${body.status}.`},
          'Barangay Administrator', 'Barangay Administrator'
        )`;
      await sql`
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        VALUES (
          ${`aud-${Date.now().toString(36)}`}, ${timestamp}, 'Barangay Administrator',
          'Barangay Administrator', 'Update status', ${tracking}, 'server',
          ${`Status changed to ${body.status}`}
        )`;
      return NextResponse.json({ ok: true, persisted: true, status: body.status });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Update failed" },
      { status: 500 }
    );
  }
}