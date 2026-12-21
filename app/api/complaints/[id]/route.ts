import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  maySeeBarangay,
  requireStaff,
  requireSuperAdmin,
} from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { COMPLAINT_STATUSES, type ComplaintStatus } from "@/lib/types";
import { trackingKey } from "@/lib/tracking-format";
import { manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

/**
 * Every state a complaint can be moved to. An unknown string is refused.
 *
 * Exactly four, per the thesis scope. A hearing is an event recorded against an
 * `In Progress` complaint, not a fifth stage — see the hearing action below.
 */
const STATUSES: ComplaintStatus[] = COMPLAINT_STATUSES;

interface UpdatePayload {
  action: "status" | "hearing";
  status?: string;
  remarks?: string;
  /** When a hearing is called: the notice's date and time, and its venue. */
  hearingAt?: string;
  hearingWhere?: string;
  /**
   * What was actually done, required when a case is marked Resolved.
   *
   * Nothing used to write the `resolution` column, so a record could be "marked
   * resolved" with no account of the work: the resident's page showed the
   * heading "This complaint has been resolved" above an empty paragraph, and
   * the staff page said the case had not been resolved yet. Both pages read
   * that column, and no screen ever filled it.
   */
  resolution?: string;
}

/**
 * Updates a complaint record: a status change, or calling a hearing.
 *
 * Assigned is retained only for historical records, not as a new status.
 * Existing records can be moved to a current status without rewriting history.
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
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    body = parsed as UpdatePayload;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (
    (body.status !== undefined && typeof body.status !== "string") ||
    (body.resolution !== undefined && typeof body.resolution !== "string") ||
    (body.remarks !== undefined && typeof body.remarks !== "string") ||
    (body.hearingAt !== undefined && typeof body.hearingAt !== "string") ||
    (body.hearingWhere !== undefined && typeof body.hearingWhere !== "string") ||
    (typeof body.resolution === "string" && body.resolution.trim().length > 5000) ||
    (typeof body.remarks === "string" && body.remarks.trim().length > 2000)
  ) {
    return NextResponse.json(
      { error: "Status, resolution, and remarks must be text values within the field limits." },
      { status: 400 }
    );
  }

  if (body.action !== "status" && body.action !== "hearing") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  // Keep the older complaint-update client compatible without maintaining a
  // second hearing implementation. The hearing endpoint owns event creation,
  // conflict checks, scope validation, audit history and resident notices.
  if (body.action === "hearing") {
    const { POST: scheduleHearing } = await import("./hearings/route");
    const response = await scheduleHearing(
      new Request(request.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "schedule",
          hearingAt: body.hearingAt,
          venue: body.hearingWhere || "Barangay Hall",
          purpose: "Complaint hearing",
        }),
      }),
      { params: Promise.resolve({ id }) }
    );
    if (!response) {
      return NextResponse.json(
        { ok: false, error: "The hearing could not be saved." },
        { status: 500, headers: { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" } }
      );
    }
    if (!response.ok) return response;
    const data = await response.json();
    return NextResponse.json(
      {
        ...data,
        persisted: true,
        hearingAt: body.hearingAt,
        hearingWhere: body.hearingWhere || "Barangay Hall",
      },
      {
        status: response.status,
        headers: { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" },
      }
    );
  }

  if (!body.status) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }
  if (!STATUSES.includes(body.status as ComplaintStatus)) {
    return NextResponse.json(
      { error: `"${body.status}" is not a status this system records.` },
      { status: 400 }
    );
  }
  // The permission matrix can withdraw status changes from staff.
  if (!(await isAllowed(guarded.session.role, "change_status"))) {
    return NextResponse.json(
      {
        ok: false,
        error: "That action is switched off for your role in Admin → Permissions.",
      },
      { status: 403 }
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
    const timestamp = manilaNaiveTimestamp();
    const timelineTimestamp = new Date().toISOString();
    const today = manilaToday();

    // Staff access is authorized by the signed-in role and barangay scope;
    // tracking-number verification is not an additional access gate.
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

    const status = body.status!;
    const resolving = status === "Resolved";
    const resolutionText = (body.resolution ?? "").trim();
    // Resolving is the one transition that has to leave an account of itself.
    // Checked after the scope test so another office's record still answers
    // "not yours" rather than "a note is missing".
    if (resolving && !resolutionText) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Describe what was done before marking this complaint resolved. The complainant sees this note.",
        },
        { status: 400 }
      );
    }
    const details = resolving
      ? resolutionText
      : (body.remarks ?? `Complaint status changed to ${status}.`);
    const timelineTitle = resolving ? "Complaint resolved" : `Status updated to ${status}`;
    const rows = await sql`
      WITH changed AS (
        UPDATE complaints SET status = ${status}, updated_at = ${today},
          resolution = CASE WHEN ${resolving} THEN ${resolutionText} ELSE resolution END,
          resolution_date = CASE WHEN ${resolving} THEN ${today}::date ELSE resolution_date END
        WHERE id = ${id} AND (${guarded.session.role} = 'super_admin' OR barangay_id = ${guarded.session.barangayId ?? null})
        RETURNING id, tracking_number, resident_user_id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        SELECT ${`${id}-tl-${randomUUID()}`}, id, ${timelineTimestamp}, ${status},
          ${timelineTitle}, ${details},
          ${guarded.session.name}, ${guarded.session.role} FROM changed RETURNING id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${timestamp}, ${guarded.session.name}, ${guarded.session.role},
          'Update status', tracking_number, 'server', ${details}
        FROM changed RETURNING id
      ), notices AS (
        INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
        SELECT ${`ntf-${randomUUID()}`}, resident_user_id,
          ${resolving ? "Complaint resolved" : "Complaint updated"},
          ${resolving
            ? `Your complaint is marked resolved: ${resolutionText}`
            : `Your complaint status is now ${status}.`},
          ${timestamp}, FALSE, 'status', id
        FROM changed WHERE resident_user_id IS NOT NULL RETURNING id
      ) SELECT id FROM changed`;
    if (!rows.length) return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    return NextResponse.json({
      ok: true,
      persisted: true,
      status,
      ...(resolving ? { resolution: resolutionText } : {}),
    });
  } catch (error) {
    console.error("Complaint update failed:", error);
    return NextResponse.json(
      { ok: false, error: "The update could not be saved. Please try again." },
      { status: 500 }
    );
  }
}
/**
 * DELETE /api/complaints/[id] — remove a complaint record entirely.
 *
 * Deleting is the only operation in this system that destroys history, so it is
 * deliberately narrow:
 *
 *  - **Municipal office only.** A barangay administrator can work a case but
 *    cannot erase one; a record that offends someone in the barangay has to be
 *    escalated to the municipality, where a second pair of eyes decides.
 *  - **The record must be confirmed first.** The caller states the tracking
 *    number it believes it is deleting, and a mismatch is refused. A stale tab
 *    or a misread row cannot therefore delete the wrong case.
 *  - **Only records with no work done on them, and not already settled.** A
 *    filing made in error, a duplicate, or a test entry is deletable. A case
 *    that has been heard, acted on, or concluded is not: conclusion is the
 *    point at which a record becomes the office's account of what happened, and
 *    this system does not quietly rewrite that.
 *  - **The deletion is audited before it happens.** The audit row carries the
 *    tracking number, title and barangay of what went, written first so the
 *    trail survives even if the delete itself fails.
 *
 * Child rows (timeline, hearings, actions, attachments, persons, access grants)
 * go with the complaint through ON DELETE CASCADE. Notifications keep their
 * text and lose the dead link, because the notice was still sent.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  const { id } = await params;

  let body: { confirmTrackingNumber?: string };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (body.confirmTrackingNumber !== undefined && typeof body.confirmTrackingNumber !== "string") {
    return NextResponse.json({ error: "Enter the tracking number to confirm the deletion." }, { status: 400 });
  }
  const confirmed = (body.confirmTrackingNumber ?? "").trim();
  if (!confirmed) {
    return NextResponse.json(
      { error: "Enter the tracking number to confirm the deletion." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "This deployment cannot store records because no database is configured." },
      { status: 503 }
    );
  }

  try {
    const sql = getSql()!;

    const rows = (await sql`
      SELECT tracking_number, title, barangay_id, status, hearing_at
      FROM complaints WHERE id = ${id}
    `) as Array<{
      tracking_number: string;
      title: string;
      barangay_id: string;
      status: string;
      hearing_at: string | null;
    }>;

    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    }

    // Compared through `trackingKey`: case and spacing are not meaning, and a
    // legacy number must be confirmable in the shape it is printed in.
    if (trackingKey(record.tracking_number) !== trackingKey(confirmed)) {
      return NextResponse.json(
        {
          ok: false,
          error: `That is not the tracking number for this record. It is ${record.tracking_number}.`,
        },
        { status: 409 }
      );
    }

    // Anything that shows the office actually worked the case blocks deletion.
    // Deliberately not "has a timeline": every filing has one, including the
    // entry that says it was submitted.
    const worked = (await sql`
      SELECT
        (SELECT COUNT(*) FROM hearings WHERE complaint_id = ${id}) AS hearings,
        (SELECT COUNT(*) FROM actions_taken WHERE complaint_id = ${id}) AS actions,
        (SELECT COUNT(*) FROM attachments WHERE complaint_id = ${id}) AS attachments
    `) as Array<{ hearings: number | string; actions: number | string; attachments: number | string }>;

    const counts = {
      hearings: Number(worked[0]?.hearings ?? 0),
      actions: Number(worked[0]?.actions ?? 0),
      attachments: Number(worked[0]?.attachments ?? 0),
    };

    // A concluded record is the office's account of what happened.
    //
    // Checked against the stored status rather than `normalizeStatus`, and
    // against the whole legacy set rather than the four current stages. The API
    // still writes `Hearing Scheduled` for a called hearing, so normalising
    // first would turn a case with parties summoned into plain `Submitted` —
    // the one state that looks safe to delete.
    const CONCLUDED = ["Resolved", "Closed", "Rejected"];
    if (CONCLUDED.includes(record.status)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "This complaint has been concluded, and a concluded record is the office's account of the case. It cannot be deleted.",
        },
        { status: 409 }
      );
    }

    if (record.hearing_at) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Parties have been summoned to a hearing on this complaint, so it is part of the office's record. Mark it Resolved with a note instead of deleting it.",
        },
        { status: 409 }
      );
    }

    if (counts.hearings > 0 || counts.actions > 0 || counts.attachments > 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "This complaint has hearings, recorded actions or evidence against it, so it is part of the office's record. Mark it Resolved with a note instead of deleting it.",
        },
        { status: 409 }
      );
    }

    // Written before the delete, so the trail survives a failed delete.
    await sql`
      INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
      VALUES (
        ${`aud-${randomUUID()}`},
        ${manilaNaiveTimestamp()},
        ${guarded.session.name},
        ${guarded.session.role},
        'Delete complaint',
        ${record.tracking_number},
        'server',
        ${`Deleted "${record.title}" (${record.tracking_number}) filed in barangay ${record.barangay_id}. Status at deletion: ${record.status}.`}
      )
    `;

    await sql`DELETE FROM complaints WHERE id = ${id}`;

    return NextResponse.json(
      { ok: true, deleted: record.tracking_number },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("Deleting a complaint failed:", error);
    return NextResponse.json(
      { ok: false, error: "The complaint could not be deleted. Please try again." },
      { status: 500 }
    );
  }
}
