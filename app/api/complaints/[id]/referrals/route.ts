import { manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  getKpCaseById,
  getKpHolidays,
  getReferralsForComplaint,
  newKpId,
} from "@/lib/kp-repository";
import {
  clean,
  jsonBody,
  KP_NO_STORE,
  kpDeny,
  requireKpCapability,
  scopedComplaint,
  validDate,
} from "@/lib/kp-api";
import {
  REFERRAL_CLIENT_TYPES,
  REFERRAL_RESPONSE_STATUSES,
  referralClientTypeForChannel,
  referralFollowUpDate,
} from "@/lib/referrals";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_referrals");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  return NextResponse.json({ ok: true, referrals: await getReferralsForComplaint(id) }, { headers: KP_NO_STORE });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_referrals");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try { body = jsonBody(await request.json()); } catch { return kpDeny(400, "Invalid request body."); }
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  const complaint = scoped.complaint;

  const destination = clean(body.destination, 300);
  if (!destination) return kpDeny(400, "Enter the referral destination.");
  const clientType = body.clientType === undefined
    ? referralClientTypeForChannel(String(complaint.channel ?? ""))
    : typeof body.clientType === "string" && REFERRAL_CLIENT_TYPES.includes(body.clientType as never)
      ? body.clientType as (typeof REFERRAL_CLIENT_TYPES)[number]
      : null;
  if (!clientType) return kpDeny(400, "Choose WC, LC, PC, or OC.");
  const trackingReference = clean(body.trackingReference, 120) || complaint.tracking_number;
  const releasedDate = body.releasedDate === undefined
    ? manilaToday()
    : body.releasedDate;
  if (!validDate(releasedDate)) return kpDeny(400, "Enter a valid release date.");
  const holidays = await getKpHolidays(complaint.barangay_id);
  const followUpDate = referralFollowUpDate(releasedDate, holidays);
  // Booleans and the response status are validated, not coerced: a present
  // value that is not a boolean (or not a known status) is refused instead of
  // silently becoming false / "Awaiting response".
  if (
    (body.letterGenerated !== undefined && typeof body.letterGenerated !== "boolean") ||
    (body.cssEnabled !== undefined && typeof body.cssEnabled !== "boolean") ||
    (body.responseStatus !== undefined &&
      !(typeof body.responseStatus === "string" && REFERRAL_RESPONSE_STATUSES.includes(body.responseStatus as never)))
  ) {
    return kpDeny(400, "Answer the letter and survey flags with yes or no, and choose a valid response status.");
  }
  const letterGenerated = body.letterGenerated === true;
  const cssEnabled = body.cssEnabled === true;
  let kpCaseId: string | null = null;
  if (body.kpCaseId !== undefined && body.kpCaseId !== null && body.kpCaseId !== "" && typeof body.kpCaseId !== "string") {
    return kpDeny(400, "Choose a KP case from the list, or leave it blank.");
  }
  if (typeof body.kpCaseId === "string" && body.kpCaseId) {
    const kpCase = await getKpCaseById(body.kpCaseId);
    if (!kpCase || kpCase.complaintId !== id) return kpDeny(400, "The KP case does not belong to this complaint.");
    kpCaseId = kpCase.id;
  }
  const responseStatus = typeof body.responseStatus === "string" && REFERRAL_RESPONSE_STATUSES.includes(body.responseStatus as never)
    ? body.responseStatus
    : "Awaiting response";
  const referralId = newKpId("ref");
  const timestamp = new Date().toISOString();
  const walkInName = clientType === "WC" ? clean(body.walkInName, 160) || null : null;
  const walkInAddress = clientType === "WC" ? clean(body.walkInAddress, 300) || null : null;
  const walkInContact = clientType === "WC" ? clean(body.walkInContact, 80) || null : null;

  try {
    await sql.query(
      `WITH saved AS (
         INSERT INTO referrals (
           id, complaint_id, kp_case_id, barangay_id, destination, client_type,
           tracking_reference, released_date, letter_generated, letter_generated_at,
           letter_template_status, response_status, follow_up_date, css_enabled,
           walk_in_name, walk_in_address, walk_in_contact, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::date,$9,$10,
                   'pending-source-verification',$11,$12::date,$13,$14,$15,$16,$17)
         RETURNING id
       ), audited AS (
         INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
         SELECT $18,$19,$20,$21,'Record referral',$22,'server',$23 FROM saved RETURNING id
       ) SELECT id FROM saved`,
      [
        referralId, id, kpCaseId, complaint.barangay_id, destination, clientType,
        trackingReference, releasedDate, letterGenerated,
        letterGenerated ? timestamp : null, responseStatus, followUpDate, cssEnabled,
        walkInName, walkInAddress, walkInContact, guarded.session.userId,
        `ref-aud-${randomUUID()}`, manilaNaiveTimestamp(),
        guarded.session.name, guarded.session.role, complaint.tracking_number,
        `Destination: ${destination}; client type: ${clientType}; follow-up: ${followUpDate}`,
      ]
    );
  } catch (error) {
    console.error("Recording referral failed:", error);
    return kpDeny(500, "The referral could not be saved.");
  }
  const referrals = await getReferralsForComplaint(id);
  return NextResponse.json({ ok: true, referral: referrals.find((referral) => referral.id === referralId) }, { headers: KP_NO_STORE, status: 201 });
}
