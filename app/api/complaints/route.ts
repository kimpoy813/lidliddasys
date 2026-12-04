import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getComplaints } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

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
      { error: `Missing required fields: ${missing.join(", ")}` },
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
        landmark, priority, is_anonymous
      ) VALUES (
        ${id}, ${trackingNumber}, ${body.title}, ${body.category}, 'Submitted',
        ${channel}, ${today}, ${today}, ${body.barangayId}, ${complainantName},
        ${anonymous ? "Not provided" : body.contact},
        ${anonymous ? "Not provided" : body.address}, ${body.description},
        ${body.incidentDate || null}, ${body.location}, ${body.landmark ?? null},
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

    return NextResponse.json({
      ok: true,
      persisted: true,
      trackingNumber,
      id,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to save complaint",
      },
      { status: 500 }
    );
  }
}