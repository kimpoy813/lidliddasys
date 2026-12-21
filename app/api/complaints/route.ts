import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { allocateTrackingNumber } from "@/lib/tracking";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getCategoryNames, isAllowed } from "@/lib/config";
import { getActiveBarangays, getBarangays, getComplaints } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { getSession } from "@/lib/session-server";
import { isValidDateOnly, manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";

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

/**
 * Runtime validation for a filing payload.
 *
 * TypeScript interfaces describe what a well-behaved client sends; they do
 * not check what actually arrived. Every field the insert touches is checked
 * here as data: presence, type, length, and membership of the enumerations.
 * Nothing is coerced into a different meaning — the string "false" is not an
 * anonymous filing, an unknown involvement is not silently rewritten to
 * "Person complained against", and a number does not become a name. Invalid
 * input gets a 400 that says what to fix, before any authorization or
 * database work, instead of a 500 from deep in the insert.
 */
const CHANNELS = ["Online", "Walk-in"] as const;
const PRIORITIES = ["Normal", "Urgent"] as const;
const INVOLVEMENTS = ["Person complained against", "Witness", "Other involved person"] as const;
const INVOLVES_OTHERS = ["Yes", "No", "Unknown"] as const;

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  const body = rawBody as Record<string, unknown>;
  const fail = (error: string) =>
    NextResponse.json({ ok: false, error }, { status: 400 });

  // This endpoint stores JSON, not file contents. Never claim an attachment
  // was uploaded when only a filename was sent by an older client.
  if (body.attachments !== undefined && (!Array.isArray(body.attachments) || body.attachments.length > 0)) {
    return NextResponse.json({ ok: false, error: "Submit the complaint first, then upload evidence from its detail page." }, { status: 400 });
  }

  // Enumerations and booleans are validated as values, never coerced:
  // Boolean("false") is true, and new Date(123) is a date in 1970. An absent
  // value keeps the form's default; a present-but-invalid one is an error.
  if (body.anonymous !== undefined && typeof body.anonymous !== "boolean") {
    return fail("Answer whether the filing is anonymous with yes or no.");
  }
  const anonymousInput = body.anonymous === true;
  const channelInput = body.channel === undefined ? "Online" : body.channel;
  if (!(CHANNELS as readonly unknown[]).includes(channelInput)) {
    return fail("Choose the submission channel: Online or Walk-in.");
  }
  const channel = channelInput as (typeof CHANNELS)[number];

  // Authorization precedes field validation for walk-ins. A "walk-in" record
  // claims it was taken at the barangay hall by an administrator; only staff
  // may make that claim. An unauthenticated caller forging one gets the
  // 401/403 refusal itself — not a tour of the form's validation rules, which
  // gated this check behind them and answered 400 instead.
  let session: Awaited<ReturnType<typeof getSession>> = null;
  if (channel === "Walk-in") {
    const guarded = await requireStaff();
    if ("response" in guarded) return guarded.response;
    session = guarded.session;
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
  }
  if (
    body.priority !== undefined &&
    !(PRIORITIES as readonly unknown[]).includes(body.priority)
  ) {
    return fail("Choose Normal or Urgent for the priority.");
  }
  const priority = (body.priority as (typeof PRIORITIES)[number] | undefined) ?? "Normal";
  if (
    body.involvesOthers !== undefined &&
    !(INVOLVES_OTHERS as readonly unknown[]).includes(body.involvesOthers)
  ) {
    return fail("Choose Yes, No, or Unknown for persons involved.");
  }
  const involvesOthers = body.involvesOthers as (typeof INVOLVES_OTHERS)[number] | undefined;

  // Text fields: required ones must be present, textual, non-blank, and
  // within the stated length; optional ones must at least be text when sent.
  let textError = "";
  function textField(key: string, label: string, maxLength: number): string {
    const value = body[key];
    if (value === undefined) return "";
    if (typeof value !== "string") {
      textError = `${label} must be text.`;
      return "";
    }
    const trimmed = value.trim();
    if (trimmed.length > maxLength) {
      textError = `${label} cannot exceed ${maxLength} characters.`;
      return "";
    }
    return trimmed;
  }

  const required: Array<[string, string, number]> = [
    ["category", "Category", 120],
    ["title", "Title", 300],
    ["description", "Description", 10000],
    ["barangayId", "Barangay", 100],
    ["location", "Location", 500],
  ];
  const missing = required
    .filter(([key]) => typeof body[key] !== "string" || !(body[key] as string).trim())
    .map(([key]) => key);
  if (missing.length) {
    // A present-but-non-text value is a type error; an absent or blank one is
    // the missing-field error clients already know how to read.
    const nonText = required.find(([key]) => body[key] !== undefined && typeof body[key] !== "string");
    if (nonText) {
      return fail(`${nonText[1]} must be text.`);
    }
    return fail(`Missing required fields: ${missing.join(", ")}`);
  }
  const category = textField("category", "Category", 120);
  const title = textField("title", "Title", 300);
  const description = textField("description", "Description", 10000);
  const barangayId = textField("barangayId", "Barangay", 100);
  const location = textField("location", "Location", 500);

  const complainantName = textField("complainantName", "Complainant name", 200);
  const contact = textField("contact", "Contact number", 120);
  const address = textField("address", "Home address", 500);
  const landmark = textField("landmark", "Landmark", 300);
  const personsInvolvedText = textField("personsInvolved", "Persons involved", 5000);
  if (textError) return fail(textError);

  // The form requires contact details unless the filing is anonymous; the
  // name can also come from a signed-in resident's account (checked below,
  // once the session is known), so it is required here only for walk-ins.
  if (!anonymousInput) {
    if (!contact) return fail("Enter a contact number, or file anonymously.");
    if (!address) return fail("Enter the home address, or file anonymously.");
    if (channel === "Walk-in" && !complainantName) {
      return fail("Enter the complainant's full name for a walk-in record.");
    }
  }

  // The incident date is optional for older clients, but when sent it must be
  // a real calendar day — "next week" or 2026-02-30 must not reach a DATE
  // column and fail there, or worse, store rolled over.
  let incidentDate = "";
  if (body.incidentDate !== undefined && body.incidentDate !== "") {
    if (typeof body.incidentDate !== "string" || !isValidDateOnly(body.incidentDate.trim())) {
      return fail("Enter a valid incident date, or leave it blank.");
    }
    incidentDate = body.incidentDate.trim();
  }

  // Persons involved are optional, but their shape is not: reject anything
  // that would not fit the table rather than silently dropping a name the
  // complainant took the trouble to type, or relabelling the involvement
  // they chose.
  if (body.persons !== undefined && !Array.isArray(body.persons)) {
    return fail("Persons involved must be a list.");
  }
  if (Array.isArray(body.persons) && body.persons.length > 20) {
    return fail("A complaint can name up to 20 people.");
  }
  const persons: Array<{ name: string; address: string; involvement: string; details: string }> = [];
  for (const [index, entry] of (body.persons ?? []).entries()) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return fail(`Person ${index + 1} involved must be an entry with a name and details.`);
    }
    const record = entry as Record<string, unknown>;
    const personText = (key: string, maxLength: number): string | null => {
      const value = record[key];
      if (value === undefined) return "";
      if (typeof value !== "string") return null;
      const trimmed = value.trim();
      return trimmed.length > maxLength ? null : trimmed;
    };
    const name = personText("name", 160);
    const personAddress = personText("address", 240);
    const details = personText("details", 400);
    if (name === null || personAddress === null || details === null) {
      return fail(
        `Person ${index + 1} involved: name, address, and details must be text within the field limits.`
      );
    }
    let involvement: string = "Person complained against";
    if (record.involvement !== undefined) {
      if (
        typeof record.involvement !== "string" ||
        !(INVOLVEMENTS as readonly string[]).includes(record.involvement.trim())
      ) {
        return fail(
          `Person ${index + 1} involved: choose Person complained against, Witness, or Other involved person.`
        );
      }
      involvement = record.involvement.trim();
    }
    persons.push({ name, address: personAddress, involvement, details });
  }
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

  // The category must be one the municipal office currently offers. A form left
  // open overnight after a category was switched off would otherwise file a
  // record the reports cannot group.
  const knownCategories = await getCategoryNames();
  if (!knownCategories.includes(category)) {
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
  const knownBarangay = (await getActiveBarangays()).some((b) => b.id === barangayId);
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

  // The staff-session and capability gate for walk-ins ran above, before
  // field validation. What remains is the barangay scope, checked now that
  // barangayId is a validated value.
  if (channel === "Walk-in" && session) {

    // A barangay administrator records walk-ins for their own barangay. The
    // form locks the field, but a direct POST would otherwise file a complaint
    // into another barangay — where it would also be invisible to the admin who
    // created it, since their register is scoped to their own barangay.
    if (
      session.role === "barangay_admin" &&
      session.barangayId &&
      barangayId !== session.barangayId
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
  // assigned barangay is authoritative; enforce that here as well so a
  // hand-written request cannot put the record elsewhere.
  let incidentLocation = location;
  if (
    channel === "Walk-in" &&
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
    const today = manilaToday();
    const timestamp = manilaNaiveTimestamp();
    // Timeline history needs more than minute precision when several actions
    // are recorded together. Keep the legacy audit/notice stamp unchanged.
    const timelineTimestamp = new Date().toISOString();
    const anonymous = anonymousInput && channel !== "Walk-in";

    // A signed-in resident files under their own name, so a complaint cannot be
    // logged against somebody else by editing the request.
    const signedInName =
      session && session.role === "resident" ? session.name : null;
    const effectiveComplainantName = anonymous
      ? "Anonymous Resident"
      : (signedInName ?? complainantName);
    // An online filing with no name from the form and no signed-in account to
    // supply one would insert NULL into a NOT NULL column and fail as a 500.
    // Say so as the validation error it is, with the form still open.
    if (!effectiveComplainantName) {
      return NextResponse.json(
        { ok: false, error: "Enter the complainant's full name." },
        { status: 400 }
      );
    }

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
          ${id}, ${trackingNumber}, TRUE, ${title}, ${category}, 'Submitted',
          ${channel}, ${today}, ${today}, ${barangayId}, ${effectiveComplainantName},
          ${anonymous ? "Not provided" : contact}, ${anonymous ? "Not provided" : address},
          ${description}, ${incidentDate || null}, ${incidentLocation}, ${landmark || null},
          ${personsInvolvedText || null}, ${involvesOthers ?? null},
          ${priority}, ${anonymous},
          ${channel === "Online" && session?.role === "resident" ? session.userId : null}
        ) RETURNING id, tracking_number, barangay_id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        SELECT ${`${id}-tl-1`}, id, ${timelineTimestamp}, 'Submitted',
          ${channel === "Walk-in" ? "Walk-in complaint recorded" : "Complaint submitted online"},
          ${channel === "Walk-in" ? "Complaint recorded at the barangay hall." : "Complaint received through the resident portal."},
          ${channel === "Walk-in" ? (session?.name ?? "Staff") : effectiveComplainantName},
          ${channel === "Walk-in" ? "Staff" : "Resident"}
        FROM created RETURNING id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${timestamp},
          ${channel === "Walk-in" ? (session?.name ?? "Staff") : effectiveComplainantName},
          ${channel === "Walk-in" ? (session?.role ?? "Staff") : "Resident"},
          ${channel === "Walk-in" ? "Record walk-in complaint" : "File complaint"},
          tracking_number, 'server', ${`${channel} complaint submitted under ${category}`}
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
      contact
    ) {
      await sql`
        UPDATE users SET
          contact = ${contact},
          address = ${address || null},
          barangay_id = COALESCE(${barangayId || null}, barangay_id)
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