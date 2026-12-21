import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { allocateTrackingNumber } from "@/lib/tracking";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getCategoryNames, isAllowed } from "@/lib/config";
import { getActiveBarangays, getBarangays, getComplaints } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

/** Postgres SQLSTATE for "column does not exist" and friends. */
const SCHEMA_ERROR_CODES = new Set(["42P01", "42703", "42P10"]);

/**
 * Turns a driver error into something a clerk can act on.
 *
 * The raw string ("column \"landmark\" of relation \"complaints\" does not
 * exist") was being shown verbatim in the form's error box, which tells the
 * person nothing they can do and looks like the complaint was at fault. It is a
 * deployment problem, and it should say so.
 */
function describeWriteFailure(error: unknown): { message: string; status: number } {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  if (SCHEMA_ERROR_CODES.has(code)) {
    return {
      message:
        "The database is missing a field this form writes. This is a deployment problem, not a problem with the complaint: run the setup endpoint again to complete the schema upgrade, then retry.",
      status: 503,
    };
  }
  return {
    message: "The complaint could not be saved. Please try again or contact the municipal office.",
    status: 500,
  };
}

/**
 * Returns complaint records to staff only. These rows carry complainants'
 * names, addresses, and contact numbers, so an anonymous request must not be
 * able to enumerate them. A barangay administrator is scoped to their own
 * barangay; the municipal office sees everything.
 */
export async function GET() {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

  const { session } = guarded;
  const complaints = await getComplaints();
  const visible =
    session.role === "super_admin"
      ? complaints
      : complaints.filter((c) => c.barangayId === session.barangayId);

  return NextResponse.json({
    ok: true,
    count: visible.length,
    complaints: visible,
  });
}

interface ComplaintPayload {
  complainantName: string;
  contact: string;
  address: string;
  anonymous?: boolean;
  category: string;
  title: string;
  description: string;
  incidentDate: string;
  barangayId: string;
  location: string;
  landmark?: string;
  /** The other people named in the complaint: the subject, and any witnesses. */
  personsInvolved?: string;
  /** The Yes/No/Unknown answer to whether anyone else is involved. */
  involvesOthers?: "Yes" | "No" | "Unknown";
  /** The structured list, sent when the answer is Yes. */
  persons?: Array<{
    name?: string;
    address?: string;
    involvement?: string;
    details?: string;
  }>;
  priority?: string;
  channel?: "Online" | "Walk-in";
  attachments?: string[];
}

export async function POST(request: Request) {
  let body: ComplaintPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // This endpoint stores JSON, not file contents. Never claim an attachment
  // was uploaded when only a filename was sent by an older client.
  if (body.attachments !== undefined && (!Array.isArray(body.attachments) || body.attachments.length > 0)) {
    return NextResponse.json({ ok: false, error: "Submit the complaint first, then upload evidence from its detail page." }, { status: 400 });
  }

  const required = ["category", "title", "description", "barangayId", "location"];
  const missing = required.filter((key) => !body[key as keyof ComplaintPayload]);
  if (missing.length) {
    return NextResponse.json(
      { ok: false, error: `Missing required fields: ${missing.join(", ")}` },
      { status: 400 }
    );
  }

  // The category must be one the municipal office currently offers. A form left
  // open overnight after a category was switched off would otherwise file a
  // record the reports cannot group.
  const knownCategories = await getCategoryNames();
  if (!knownCategories.includes(String(body.category))) {
    return NextResponse.json(
      {
        ok: false,
        error: "That category is not available. Reload the form and choose again.",
      },
      { status: 400 }
    );
  }

  // A barangay id that does not exist makes the insert fail on the foreign key
  // after the clerk has filled four steps. It also produces a record that no
  // barangay register can display, which reads as a lost complaint.
  const knownBarangay = (await getActiveBarangays()).some((b) => b.id === body.barangayId);
  if (!knownBarangay) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "The selected barangay is not registered in this system. Choose a participating barangay, or add it in Admin → Barangays first.",
      },
      { status: 400 }
    );
  }

  // A "walk-in" record claims it was taken at the barangay hall by an
  // administrator. Only staff may make that claim, otherwise anyone could file
  // a complaint in an official's name.
  let session = null;
  if (body.channel === "Walk-in") {
    const guarded = await requireStaff();
    if ("response" in guarded) return guarded.response;
    session = guarded.session;

    // A barangay administrator records walk-ins for their own barangay. The
    // form locks the field, but a direct POST would otherwise file a complaint
    // into another barangay — where it would also be invisible to the admin who
    // created it, since their register is scoped to their own barangay.
    if (
      session.role === "barangay_admin" &&
      session.barangayId &&
      body.barangayId !== session.barangayId
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "A walk-in can only be recorded for your own barangay. Contact the municipal office for another barangay.",
        },
        { status: 403 }
      );
    }
    if (session.role === "barangay_admin" && !session.barangayId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Your account has no barangay assigned, so it cannot record complaints yet. Ask the municipal office to assign one in Admin → Users.",
        },
        { status: 403 }
      );
    }
    // Recording a walk-in is a switch the municipal office owns (spec §8).
    // With no stored permission row this falls back to the role default,
    // which is allowed for both staff roles — an upgrade changes nothing.
    if (!(await isAllowed(session.role, "record_walk_in"))) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Recording walk-in complaints is switched off for your role in Admin → Permissions.",
        },
        { status: 403 }
      );
    }
  } else if (!session) {
    // Everything else (an online filing) is read for the resident capability
    // check below; the same session call was already made inside the write.
    session = await getSession();
    if (session?.role === "resident" && !(await isAllowed("resident", "file_complaint"))) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Online filing is switched off for residents in Admin → Permissions. File at the barangay hall instead.",
        },
        { status: 403 }
      );
    }
  }

  // The form keeps the barangay selector separate from the street/place field,
  // then combines them in the submitted location so the user does not have to
  // type the barangay twice. For a barangay-admin walk-in, the session's
  // assigned barangay is authoritative; enforce that prefix here as well so a
  // hand-written request cannot put the record elsewhere.
  let incidentLocation = body.location.trim();
  if (
    body.channel === "Walk-in" &&
    session?.role === "barangay_admin" &&
    session.barangayId
  ) {
    const barangay = (await getBarangays()).find(
      (b) => b.id === session!.barangayId
    );
    const prefix = barangay ? `Barangay ${barangay.name}` : "";
    if (
      prefix &&
      incidentLocation.toLowerCase().indexOf(prefix.toLowerCase()) !== 0
    ) {
      incidentLocation = `${prefix}, ${incidentLocation}`;
    }
  }

  if (!isDatabaseConfigured()) {
    // Refuse rather than accept-and-lose. A tracking number that resolves to
    // nothing is worse than a clear error.
    return NextResponse.json(
      {
        ok: false,
        persisted: false,
        error:
          "This deployment cannot store records because no database is configured. Please contact the Municipal Office.",
      },
      { status: 503 }
    );
  }

  // Persons involved are optional, but their shape is not: reject anything that
  // would not fit the table rather than silently dropping a name the
  // complainant took the trouble to type.
  const INVOLVEMENTS = ["Person complained against", "Witness", "Other involved person"] as const;
  if (body.involvesOthers !== undefined && !["Yes", "No", "Unknown"].includes(body.involvesOthers)) {
    return NextResponse.json({ ok: false, error: "Choose Yes, No, or Unknown for persons involved." }, { status: 400 });
  }
  if (body.persons !== undefined && !Array.isArray(body.persons)) {
    return NextResponse.json({ ok: false, error: "Persons involved must be a list." }, { status: 400 });
  }
  if (Array.isArray(body.persons) && body.persons.length > 20) {
    return NextResponse.json({ ok: false, error: "A complaint can name up to 20 people." }, { status: 400 });
  }
  const persons = (body.persons ?? []).map((person) => ({
    name: (person.name ?? "").trim().slice(0, 160),
    address: (person.address ?? "").trim().slice(0, 240),
    involvement: INVOLVEMENTS.includes(person.involvement as (typeof INVOLVEMENTS)[number])
      ? (person.involvement as string)
      : "Person complained against",
    details: (person.details ?? "").trim().slice(0, 400),
  }));
  // Rows with nothing in them at all are skipped, exactly as the old per-row
  // insert did. `ord` keeps the typed order stable when the list is read back:
  // all rows share one statement, so their default timestamp is identical.
  const personRows = persons
    .filter((person) => person.name || person.address || person.details)
    .map((person, ord) => ({
      id: `per-${randomUUID()}`,
      name: person.name || null,
      address: person.address || null,
      involvement: person.involvement,
      details: person.details || null,
      ord,
    }));

  try {
    const sql = getSql()!;
    // The number is also a lookup secret: cryptographically random, drawn from
    // an alphabet with no O/0 or I/1, and checked against the table so a
    // collision can never surface as a duplicate record.
    const trackingNumber = await allocateTrackingNumber(async (candidate) => {
      const clash = await sql`SELECT 1 FROM complaints WHERE tracking_number = ${candidate} LIMIT 1`;
      return clash.length > 0;
    });
    const id = `cmp-${randomUUID()}`;
    const today = new Date().toISOString().slice(0, 10);
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    // Timeline history needs more than minute precision when several actions
    // are recorded together. Keep the legacy audit/notice stamp unchanged.
    const timelineTimestamp = new Date().toISOString();
    const channel = body.channel ?? "Online";
    const anonymous = Boolean(body.anonymous) && channel !== "Walk-in";

    // A signed-in resident files under their own name, so a complaint cannot be
    // logged against somebody else by editing the request.
    const signedInName =
      session && session.role === "resident" ? session.name : null;
    const complainantName = anonymous
      ? "Anonymous Resident"
      : (signedInName ?? body.complainantName);

    // A single statement commits the record, history, audit and notifications
    // together. Any failed insert rolls back the entire filing.
    const stored = (await sql`
      WITH created AS (
        INSERT INTO complaints (
          id, tracking_number, public_tracking_enabled, title, category, status, channel, date_filed,
          updated_at, barangay_id, complainant_name, complainant_contact,
          complainant_address, description, incident_date, incident_location,
          landmark, persons_involved, involves_others, priority, is_anonymous, resident_user_id
        ) VALUES (
          ${id}, ${trackingNumber}, TRUE, ${body.title}, ${body.category}, 'Submitted',
          ${channel}, ${today}, ${today}, ${body.barangayId}, ${complainantName},
          ${anonymous ? "Not provided" : body.contact}, ${anonymous ? "Not provided" : body.address},
          ${body.description}, ${body.incidentDate || null}, ${incidentLocation}, ${body.landmark ?? null},
          ${body.personsInvolved?.trim() || null}, ${body.involvesOthers ?? null},
          ${body.priority ?? "Normal"}, ${anonymous},
          ${channel === "Online" && session?.role === "resident" ? session.userId : null}
        ) RETURNING id, tracking_number, barangay_id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        SELECT ${`${id}-tl-1`}, id, ${timelineTimestamp}, 'Submitted',
          ${channel === "Walk-in" ? "Walk-in complaint recorded" : "Complaint submitted online"},
          ${channel === "Walk-in" ? "Complaint recorded at the barangay hall." : "Complaint received through the resident portal."},
          ${channel === "Walk-in" ? (session?.name ?? "Staff") : complainantName},
          ${channel === "Walk-in" ? "Staff" : "Resident"}
        FROM created RETURNING id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${timestamp},
          ${channel === "Walk-in" ? (session?.name ?? "Staff") : complainantName},
          ${channel === "Walk-in" ? (session?.role ?? "Staff") : "Resident"},
          ${channel === "Walk-in" ? "Record walk-in complaint" : "File complaint"},
          tracking_number, 'server', ${`${channel} complaint submitted under ${body.category}`}
        FROM created RETURNING id
      ), notices AS (
        INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
        SELECT ${`ntf-${randomUUID()}-`} || u.id, u.id, 'New complaint',
          'A new complaint needs review.', ${timestamp}, FALSE, 'status', c.id
        FROM created c JOIN users u ON u.active = TRUE AND
          (u.role = 'super_admin' OR (u.role = 'barangay_admin' AND u.barangay_id = c.barangay_id))
        RETURNING id
      ), persons AS (
        -- Each named person in its own row, as part of the same statement so
        -- the filing is one transaction: a failed audit or notification rolls
        -- the complaint, the people it names, and the history back together.
        -- An empty list inserts nothing.
        INSERT INTO complaint_persons (id, complaint_id, name, address, involvement, details, created_at)
        SELECT p.id, c.id, p.name, p.address, p.involvement, p.details,
          NOW() + (p.ord * INTERVAL '1 millisecond')
        FROM created c
        CROSS JOIN jsonb_to_recordset(${JSON.stringify(personRows)}::jsonb)
          AS p(id text, name text, address text, involvement text, details text, ord integer)
        ORDER BY p.ord
        RETURNING id
      )
      SELECT id, tracking_number FROM created
    `) as Array<{ id: string; tracking_number: string }>;
    if (!stored.length) throw new Error("Complaint could not be confirmed.");

    /**
     * Keep a signed-in resident's profile in step with what they just filed.
     *
     * The form opens pre-filled from the profile, so a resident only ever types
     * these when the stored value is wrong or out of date. Saving it back here
     * — rather than in the browser after the redirect — means the correction
     * cannot be lost to a closed tab, and the next complaint is pre-filled with
     * what they actually wrote.
     *
     * Skipped for an anonymous filing: there is nothing to sync when the whole
     * point was to keep those details out of the record, and skipped for
     * walk-ins, where these fields describe the person at the counter rather
     * than the account that recorded them.
     */
    if (
      channel === "Online" &&
      !anonymous &&
      session?.role === "resident" &&
      body.contact?.trim()
    ) {
      await sql`
        UPDATE users SET
          contact = ${body.contact.trim()},
          address = ${body.address?.trim() || null},
          barangay_id = COALESCE(${body.barangayId || null}, barangay_id)
        WHERE id = ${session.userId}
      `;
    }

    return NextResponse.json({
      ok: true,
      persisted: true,
      trackingNumber: stored[0].tracking_number,
      id: stored[0].id,
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    const failure = describeWriteFailure(error);
    console.error("Recording a complaint failed:", error);
    return NextResponse.json(
      { ok: false, persisted: false, error: failure.message },
      { status: failure.status }
    );
  }
}