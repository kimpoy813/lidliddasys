import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireStaff } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { getKpHolidays } from "@/lib/kp-repository";
import { clean, KP_NO_STORE, kpDeny, validDate } from "@/lib/kp-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  const holidays = await getKpHolidays(
    guarded.session.role === "barangay_admin" ? guarded.session.barangayId : undefined
  );
  return NextResponse.json({ ok: true, holidays }, { headers: KP_NO_STORE });
}

export async function POST(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  if (guarded.session.role !== "super_admin" || !(await isAllowed("super_admin", "manage_kp_settings"))) {
    return kpDeny(403, "Only the municipal office can configure KP holidays.");
  }
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  const date = typeof body.date === "string" ? body.date : "";
  const name = clean(body.name, 160);
  const barangayId = typeof body.barangayId === "string" && body.barangayId ? body.barangayId : null;
  if (!validDate(date) || !name) return kpDeny(400, "Enter a valid holiday date and name.");
  if (barangayId) {
    const sql = getSql()!;
    const rows = (await sql.query(`SELECT id, active FROM barangays WHERE id = $1`, [barangayId])) as Array<{ id: string; active: boolean }>;
    if (!rows[0]) return kpDeny(400, "The selected barangay is not registered.");
    if (!rows[0].active) return kpDeny(400, "Choose an active barangay for a new holiday.");
  }
  const sql = getSql()!;
  try {
    await sql.query(
      `WITH saved AS (
         INSERT INTO kp_holidays (id, holiday_date, name, barangay_id, created_by)
         VALUES ($1, $2::date, $3, $4, $5) RETURNING id
       ), audited AS (
         INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
         SELECT $6, $7, $8, $9, 'Configure KP holiday', $10, 'server', $11 FROM saved RETURNING id
       ) SELECT id FROM saved`,
      [
        `hol-${crypto.randomUUID()}`, date, name, barangayId, guarded.session.userId,
        `aud-${crypto.randomUUID()}`, new Date().toISOString().slice(0, 16).replace("T", " "),
        guarded.session.name, guarded.session.role, barangayId ?? "municipal",
        `${name} on ${date}; barangay: ${barangayId ?? "municipal"}`,
      ]
    );
    return NextResponse.json({ ok: true }, { headers: KP_NO_STORE });
  } catch (error) {
    console.error("Saving KP holiday failed:", error);
    return kpDeny(500, "The holiday could not be saved.");
  }
}

export async function DELETE(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  if (guarded.session.role !== "super_admin" || !(await isAllowed("super_admin", "manage_kp_settings"))) {
    return kpDeny(403, "Only the municipal office can configure KP holidays.");
  }
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return kpDeny(400, "Choose a holiday to remove.");
  const sql = getSql()!;
  const rows = (await sql.query(`SELECT id, name, holiday_date, barangay_id FROM kp_holidays WHERE id = $1`, [id])) as Array<{
    id: string; name: string; holiday_date: unknown; barangay_id: string | null;
  }>;
  if (!rows[0]) return kpDeny(404, "That holiday is unavailable.");
  try {
    await sql.query(
      `WITH removed AS (
         DELETE FROM kp_holidays WHERE id = $1 RETURNING id
       ), audited AS (
         INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
         SELECT $2, $3, $4, $5, 'Remove KP holiday', $6, 'server', $7 FROM removed RETURNING id
       ) SELECT id FROM removed`,
      [
        id, `aud-${crypto.randomUUID()}`, new Date().toISOString().slice(0, 16).replace("T", " "),
        guarded.session.name, guarded.session.role, rows[0].barangay_id ?? "municipal",
        `${rows[0].name} on ${String(rows[0].holiday_date).slice(0, 10)}`,
      ]
    );
    return NextResponse.json({ ok: true }, { headers: KP_NO_STORE });
  } catch (error) {
    console.error("Removing KP holiday failed:", error);
    return kpDeny(500, "The holiday could not be removed.");
  }
}
