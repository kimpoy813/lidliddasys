import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { maySeeBarangay, requireStaff } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

interface UpdatePayload {
  action: "assign" | "status";
  personnelId?: string;
  personnelName?: string;
  status?: string;
  remarks?: string;
}

/** Updates a complaint record (personnel assignment or status). */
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

  if (body.action !== "assign" && body.action !== "status") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  if (body.action === "assign" && (!body.personnelId || !body.personnelName)) {
    return NextResponse.json({ error: "Personnel is required" }, { status: 400 });
  }
  if (body.action === "status" && !body.status) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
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