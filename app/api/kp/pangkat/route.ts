import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireStaff } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { getKpCaseById } from "@/lib/kp-repository";
import { clean, KP_NO_STORE, kpDeny, scopedComplaint, validDate } from "@/lib/kp-api";
import { manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;
  if (!(await isAllowed(guarded.session.role, "manage_lupon"))) {
    return kpDeny(403, "Maintaining Pangkat selections is switched off for your role.");
  }
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  const kpCaseId = clean(body.kpCaseId, 100);
  const memberId = clean(body.luponMemberId, 100);
  if (!kpCaseId || !memberId) return kpDeny(400, "Choose a KP case and Lupon member.");
  const kpCase = await getKpCaseById(kpCaseId);
  if (!kpCase) return kpDeny(404, "That KP case is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, kpCase.complaintId, guarded.session);
  if ("response" in scoped) return scoped.response;
  if (body.action !== undefined && body.action !== "add" && body.action !== "remove") {
    return kpDeny(400, "Choose whether to add or remove this Pangkat member.");
  }
  if (body.role !== undefined && typeof body.role !== "string") {
    return kpDeny(400, "Choose Member, Chairman, or Secretary.");
  }
  const removing = body.action === "remove";
  const members = (await sql.query(
    `SELECT id, barangay_id, active FROM lupon_members WHERE id = $1`,
    [memberId]
  )) as Array<{ id: string; barangay_id: string; active: boolean }>;
  if (!members[0] || members[0].barangay_id !== kpCase.barangayId) {
    return kpDeny(400, "The Lupon member does not belong to this case's barangay.");
  }
  if (!removing && !members[0].active) {
    return kpDeny(409, "A withdrawn or inactive roster member cannot be selected.");
  }
  const role = clean(body.role, 40) || "Member";
  if (!removing && !["Member", "Chairman", "Secretary"].includes(role)) {
    return kpDeny(400, "Choose Member, Chairman, or Secretary.");
  }
  if (body.selectionDate !== undefined && typeof body.selectionDate !== "string") {
    return kpDeny(400, "Enter a valid selection date.");
  }
  const selectionDate = typeof body.selectionDate === "string" ? body.selectionDate : manilaToday();
  if (!removing && !validDate(selectionDate)) return kpDeny(400, "Enter a valid selection date.");
  if (!removing) {
    const existingMembers = (await sql.query(
      `SELECT lupon_member_id FROM pangkat_members WHERE kp_case_id = $1`,
      [kpCaseId]
    )) as Array<{ lupon_member_id: string }>;
    const alreadySelected = existingMembers.some((member) => member.lupon_member_id === memberId);
    if (!alreadySelected && existingMembers.length >= 3) {
      return kpDeny(409, "A Pangkat has three members; remove one before adding another.");
    }
  }
  try {
    if (removing) {
      const removedRows = (await sql.query(
        `WITH removed AS (
           DELETE FROM pangkat_members WHERE kp_case_id=$1 AND lupon_member_id=$2 RETURNING id
         ), audited AS (
           INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
           SELECT $3,$4,$5,$6,'Remove Pangkat member',$7,'server',$8 FROM removed RETURNING id
         ) SELECT id FROM removed`,
        [kpCaseId, memberId, `aud-${crypto.randomUUID()}`, manilaNaiveTimestamp(),
          guarded.session.name, guarded.session.role, scoped.complaint.tracking_number, `KP case ${kpCaseId}; member ${memberId}`]
      )) as Array<{ id: string }>;
      if (!removedRows[0]) return kpDeny(404, "That Pangkat selection is not recorded.");
    } else {
      await sql.query(
        `WITH saved AS (
           INSERT INTO pangkat_members (id,kp_case_id,lupon_member_id,role,selection_date,created_by)
           VALUES ($1,$2,$3,$4,$5::date,$6)
           ON CONFLICT (kp_case_id,lupon_member_id) DO UPDATE SET role=EXCLUDED.role, selection_date=EXCLUDED.selection_date
           RETURNING id
         ), audited AS (
           INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
           SELECT $7,$8,$9,$10,'Select Pangkat member',$11,'server',$12 FROM saved RETURNING id
         ) SELECT id FROM saved`,
        [`pan-${crypto.randomUUID()}`, kpCaseId, memberId, role, selectionDate, guarded.session.userId,
          `aud-${crypto.randomUUID()}`, manilaNaiveTimestamp(),
          guarded.session.name, guarded.session.role, scoped.complaint.tracking_number, `KP case ${kpCaseId}; member ${memberId}; role ${role}`]
      );
    }
    return NextResponse.json({ ok: true }, { headers: KP_NO_STORE });
  } catch (error) {
    console.error("Saving Pangkat selection failed:", error);
    return kpDeny(500, "The Pangkat selection could not be saved.");
  }
}
