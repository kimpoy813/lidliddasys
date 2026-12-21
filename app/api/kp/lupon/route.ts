import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireStaff } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { getLuponMembers } from "@/lib/kp-repository";
import { addMonths } from "@/lib/kp";
import { clean, KP_NO_STORE, kpDeny, validDate } from "@/lib/kp-api";
import { manilaNaiveTimestamp } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

export async function GET() {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  const members = await getLuponMembers(
    guarded.session.role === "barangay_admin" ? guarded.session.barangayId : undefined
  );
  return NextResponse.json({ ok: true, members }, { headers: KP_NO_STORE });
}

export async function POST(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  if (!(await isAllowed(guarded.session.role, "manage_lupon"))) {
    return kpDeny(403, "Maintaining the Lupon roster is switched off for your role.");
  }
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  const sql = getSql()!;
  // A present id must be one: an unchecked non-string id fell into the update
  // branch, matched no row, and still answered ok:true for a member that
  // does not exist.
  if (body.id !== undefined && body.id !== null && body.id !== "" && (typeof body.id !== "string" || !body.id.trim())) {
    return kpDeny(400, "Choose a roster entry from the list, or save as new.");
  }
  if (body.active !== undefined && typeof body.active !== "boolean") {
    return kpDeny(400, "Say whether the member is active with true or false.");
  }
  if (body.action !== undefined && body.action !== "withdraw") {
    return kpDeny(400, "Choose whether to save the entry or record a withdrawal.");
  }
  const requestedId = typeof body.id === "string" && body.id ? body.id : undefined;
  const id = requestedId ?? `lup-${crypto.randomUUID()}`;
  let barangayId = typeof body.barangayId === "string" ? body.barangayId : "";
  if (requestedId) {
    const existing = (await sql.query(`SELECT barangay_id FROM lupon_members WHERE id = $1`, [id])) as Array<{ barangay_id: string }>;
    if (!existing[0]) return kpDeny(404, "That Lupon member is unavailable.");
    barangayId = existing[0].barangay_id;
  }
  if (!barangayId) barangayId = guarded.session.barangayId ?? "";
  if (guarded.session.role === "barangay_admin" && barangayId !== guarded.session.barangayId) {
    return kpDeny(403, "This roster belongs to another barangay.");
  }
  if (barangayId) {
    const registered = (await sql.query(`SELECT id FROM barangays WHERE id = $1`, [barangayId])) as Array<{ id: string }>;
    if (!registered[0]) return kpDeny(400, "The selected barangay is not registered.");
  } else if (guarded.session.role === "super_admin") {
    return kpDeny(400, "Choose a barangay for this roster entry.");
  }
  const name = clean(body.name, 160);
  if (!name) return kpDeny(400, "Enter the Lupon member's name.");
  const contact = clean(body.contact, 120) || null;
  const appointmentDate = typeof body.appointmentDate === "string" && body.appointmentDate ? body.appointmentDate : null;
  const oathDate = typeof body.oathDate === "string" && body.oathDate ? body.oathDate : null;
  const withdrawalDate = typeof body.withdrawalDate === "string" && body.withdrawalDate ? body.withdrawalDate : null;
  const withdrawalGrounds = clean(body.withdrawalGrounds, 1000) || null;
  for (const [label, value] of [["appointment", appointmentDate], ["oath", oathDate], ["withdrawal", withdrawalDate]] as const) {
    if (value && !validDate(value)) return kpDeny(400, `Enter a valid ${label} date.`);
  }
  if ((body.action === "withdraw" || withdrawalDate) && !withdrawalGrounds) {
    return kpDeny(400, "Record the grounds for withdrawal.");
  }
  if (body.action === "withdraw" && !withdrawalDate) {
    return kpDeny(400, "Record the withdrawal date.");
  }
  const active = body.action === "withdraw" || Boolean(withdrawalDate) ? false : body.active !== false;
  if (body.termEnds !== undefined && body.termEnds !== null && body.termEnds !== "" && !validDate(body.termEnds)) {
    return kpDeny(400, "Enter a valid term end date, or leave it blank to derive it from the appointment date.");
  }
  const termEnds = typeof body.termEnds === "string" && validDate(body.termEnds)
    ? body.termEnds
    : appointmentDate
      ? addMonths(appointmentDate, 36)
      : null;
  const baseValues = [
    name, contact, appointmentDate, oathDate, withdrawalDate, withdrawalGrounds,
    active, termEnds,
  ] as const;
  try {
    if (requestedId) {
      await sql.query(
        `WITH updated AS (
           UPDATE lupon_members SET name=$1, contact=$2, appointment_date=$3::date, oath_date=$4::date,
             withdrawal_date=$5::date, withdrawal_grounds=$6, active=$7, term_ends=$8::date, updated_at=NOW()
           WHERE id=$9 AND barangay_id=$10 RETURNING id
         ), audited AS (
           INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
           SELECT $11,$12,$13,$14,'Update Lupon roster',$15,'server',$16 FROM updated RETURNING id
         ) SELECT id FROM updated`,
        [...baseValues, id, barangayId, `aud-${crypto.randomUUID()}`, manilaNaiveTimestamp(),
          guarded.session.name, guarded.session.role, barangayId, `Lupon roster ${id}; active ${active}`]
      );
    } else {
      await sql.query(
        `WITH inserted AS (
           INSERT INTO lupon_members (id,name,contact,appointment_date,oath_date,withdrawal_date,
             withdrawal_grounds,active,term_ends,created_by,barangay_id)
           VALUES ($9,$1,$2,$3::date,$4::date,$5::date,$6,$7,$8::date,$10,$11) RETURNING id
         ), audited AS (
           INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
           SELECT $12,$13,$14,$15,'Add Lupon roster',$16,'server',$17 FROM inserted RETURNING id
         ) SELECT id FROM inserted`,
        [...baseValues, id, guarded.session.userId, barangayId, `aud-${crypto.randomUUID()}`, manilaNaiveTimestamp(),
          guarded.session.name, guarded.session.role, barangayId, `Lupon roster ${id}; active ${active}`]
      );
    }
    return NextResponse.json({ ok: true, id }, { headers: KP_NO_STORE });
  } catch (error) {
    console.error("Saving Lupon roster failed:", error);
    return kpDeny(500, "The Lupon roster could not be saved.");
  }
}
