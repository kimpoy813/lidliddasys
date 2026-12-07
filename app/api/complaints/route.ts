import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getBarangays, getComplaints } from "@/lib/repository";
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
    message:
      error instanceof Error
        ? error.message
        : "The complaint could not be saved.",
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
  priority?: string;
  channel?: "Online" | "Walk-in";
  attachments?: string[];
}

function nextTrackingNumber(existing: string[]): string {
  const year = new Date().getFullYear();
  const prefix = `BA-${year}-`;
  const numbers = existing
    .filter((t) => t.startsWith(prefix))
    .map((t) => parseInt(t.slice(prefix.length), 10))
    .filter((n) => Number.isFinite(n));
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
  return `${prefix}${String(next).padStart(4, "0")}`;
}

export async function POST(request: Request) {
  let body: ComplaintPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const required = ["category", "title", "description", "barangayId", "location"];
  const missing = required.filter((key) => !body[key as keyof ComplaintPayload]);
  if (missing.length) {
    return NextResponse.json(
      { ok: false, error: `Missing required fields: ${missing.join(", ")}` },
      { status: 400 }
    );
  }

  // A barangay id that does not exist makes the insert fail on the foreign key
  // after the clerk has filled four steps. It also produces a record that no
  // barangay register can display, which reads as a lost complaint.
  const knownBarangay = (await getBarangays()).some((b) => b.id === body.barangayId);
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
  }

  // The barangay is the first half of the incident location, and it is decided
  // by the record, not by the clerk. The form shows it as a fixed prefix; this
  // is the same rule enforced where it cannot be edited away, so a walk-in
  // recorded by a barangay administrator is located in that barangay even if
  // the request was written by hand. A municipal-office walk-in keeps the
  // location exactly as typed, because that office records for any barangay.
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

  try {
    const sql = getSql()!;
    const existing = (await sql`SELECT tracking_number FROM complaints`) as Array<{
      tracking_number: string;
    }>;
    const trackingNumber = nextTrackingNumber(existing.map((r) => r.tracking_number));
    const id = `cmp-${Date.now().toString(36)}`;
    const today = new Date().toISOString().slice(0, 10);
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const channel = body.channel ?? "Online";
    const anonymous = Boolean(body.anonymous) && channel !== "Walk-in";

    // A signed-in resident files under their own name, so a complaint cannot be
    // logged against somebody else by editing the request.
    if (!session) session = await getSession();
    const signedInName =
      session && session.role === "resident" ? session.name : null;
    const complainantName = anonymous
      ? "Anonymous Resident"
      : (signedInName ?? body.complainantName);

    await sql`
      INSERT INTO complaints (
        id, tracking_number, title, category, status, channel, date_filed,
        updated_at, barangay_id, complainant_name, complainant_contact,
        complainant_address, description, incident_date, incident_location,
        landmark, persons_involved, priority, is_anonymous
      ) VALUES (
        ${id}, ${trackingNumber}, ${body.title}, ${body.category}, 'Submitted',
        ${channel}, ${today}, ${today}, ${body.barangayId}, ${complainantName},
        ${anonymous ? "Not provided" : body.contact},
        ${anonymous ? "Not provided" : body.address}, ${body.description},
        ${body.incidentDate || null}, ${incidentLocation}, ${body.landmark ?? null},
        ${body.personsInvolved?.trim() || null},
        ${body.priority ?? "Normal"}, ${anonymous}
      )`;

    await sql`
      INSERT INTO timeline_entries (
        id, complaint_id, date, status, title, description, actor, actor_role
      ) VALUES (
        ${`${id}-tl-1`}, ${id}, ${timestamp}, 'Submitted',
        ${channel === "Walk-in" ? "Walk-in complaint recorded" : "Complaint submitted online"},
        ${channel === "Walk-in"
          ? "Complaint recorded at the barangay hall by the Barangay Administrator."
          : "Complaint received through the BaraAction resident portal."},
        ${complainantName}, ${channel === "Walk-in" ? "Barangay Administrator" : "Resident"}
      )`;

    if (body.attachments?.length) {
      for (let i = 0; i < body.attachments.length; i++) {
        await sql`
          INSERT INTO attachments (id, complaint_id, name, type, size, uploaded_at)
          VALUES (
            ${`${id}-ev-${i + 1}`}, ${id}, ${body.attachments[i]},
            'application/octet-stream', 'Uploaded file', ${today}
          )`;
      }
    }

    await sql`
      INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
      VALUES (
        ${`aud-${Date.now().toString(36)}`}, ${timestamp}, ${complainantName},
        ${channel === "Walk-in" ? "Barangay Administrator" : "Resident"},
        ${channel === "Walk-in" ? "Record walk-in complaint" : "File complaint"},
        ${trackingNumber}, 'server', ${`${channel} complaint submitted under ${body.category}`}
      )`;

    // Prove the record is readable before telling the clerk it was recorded.
    // Every write above is a separate statement, so a partial save is possible;
    // the confirmation screen links to the detail page, and that link must not
    // be the first place the failure shows up as a not-found page.
    const stored = (await sql`
      SELECT id, tracking_number FROM complaints WHERE id = ${id} LIMIT 1
    `) as Array<{ id: string; tracking_number: string }>;
    if (!stored.length) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "The complaint was written but could not be read back, so it has not been confirmed. Check /api/health before recording it again.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      persisted: true,
      trackingNumber: stored[0].tracking_number,
      id: stored[0].id,
    });
  } catch (error) {
    const failure = describeWriteFailure(error);
    console.error("Recording a complaint failed:", error);
    return NextResponse.json(
      { ok: false, persisted: false, error: failure.message },
      { status: failure.status }
    );
  }
}