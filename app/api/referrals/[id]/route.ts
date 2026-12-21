import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getReferralById, getKpHolidays } from "@/lib/kp-repository";
import {
  clean,
  jsonBody,
  KP_NO_STORE,
  kpDeny,
  requireKpCapability,
  scopedComplaint,
  validDate,
} from "@/lib/kp-api";
import { REFERRAL_CLIENT_TYPES, REFERRAL_RESPONSE_STATUSES, referralFollowUpDate } from "@/lib/referrals";
import { manilaNaiveTimestamp } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

async function handler(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_referrals");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const existing = await getReferralById(id);
  if (!existing) return kpDeny(404, "This referral is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, existing.complaintId, guarded.session);
  if ("response" in scoped) return scoped.response;
  let body: Record<string, unknown>;
  try { body = jsonBody(await request.json()); } catch { return kpDeny(400, "Invalid request body."); }

  const destination = clean(body.destination ?? existing.destination, 300);
  if (!destination) return kpDeny(400, "Enter the referral destination.");
  const clientType = body.clientType === undefined
    ? existing.clientType
    : typeof body.clientType === "string" && REFERRAL_CLIENT_TYPES.includes(body.clientType as never)
      ? body.clientType as (typeof REFERRAL_CLIENT_TYPES)[number]
      : null;
  if (!clientType) return kpDeny(400, "Choose WC, LC, PC, or OC.");
  const responseStatus = body.responseStatus === undefined
    ? existing.responseStatus
    : typeof body.responseStatus === "string" && REFERRAL_RESPONSE_STATUSES.includes(body.responseStatus as never)
      ? body.responseStatus
      : null;
  if (!responseStatus || !REFERRAL_RESPONSE_STATUSES.includes(responseStatus as never)) return kpDeny(400, "Choose a valid response status.");
  const releasedDate = body.releasedDate === undefined ? existing.releasedDate : body.releasedDate;
  if (!validDate(releasedDate)) return kpDeny(400, "Enter a valid release date.");
  const holidays = await getKpHolidays(existing.barangayId);
  const followUpDate = referralFollowUpDate(releasedDate, holidays);
  const optionalDate = (key: "responseDate" | "followUpCompletedDate" | "cssCompletedDate", current?: string) => {
    const value = body[key];
    if (value === undefined) return current ?? null;
    if (value === null || value === "") return null;
    return validDate(value) ? value : "invalid";
  };
  const responseDate = optionalDate("responseDate", existing.responseDate);
  const followUpCompletedDate = optionalDate("followUpCompletedDate", existing.followUpCompletedDate);
  const cssCompletedDate = optionalDate("cssCompletedDate", existing.cssCompletedDate);
  if ([responseDate, followUpCompletedDate, cssCompletedDate].includes("invalid")) return kpDeny(400, "Enter valid dates.");
  if (
    (body.cssEnabled !== undefined && typeof body.cssEnabled !== "boolean") ||
    (body.letterGenerated !== undefined && typeof body.letterGenerated !== "boolean")
  ) {
    return kpDeny(400, "Answer the letter and survey flags with yes or no.");
  }
  const cssEnabled = body.cssEnabled === undefined ? existing.cssEnabled : body.cssEnabled === true;
  const letterGenerated = body.letterGenerated === undefined ? existing.letterGenerated : body.letterGenerated === true;
  const trackingReference = clean(body.trackingReference ?? existing.trackingReference, 120);
  if (!trackingReference) return kpDeny(400, "A BaraAction tracking reference is required.");

  try {
    await sql.query(
      `WITH saved AS (
         UPDATE referrals SET destination=$2, client_type=$3, tracking_reference=$4,
           released_date=$5::date, follow_up_date=$6::date, response_status=$7,
           response_date=$8::date, follow_up_completed_date=$9::date,
           css_enabled=$10, css_completed_date=$11::date,
           letter_generated=$12, letter_generated_at=CASE WHEN $12 AND letter_generated_at IS NULL THEN NOW() ELSE letter_generated_at END,
           walk_in_name=CASE WHEN $3='WC' THEN $13 ELSE NULL END,
           walk_in_address=CASE WHEN $3='WC' THEN $14 ELSE NULL END,
           walk_in_contact=CASE WHEN $3='WC' THEN $15 ELSE NULL END,
           updated_at=NOW()
         WHERE id=$1 RETURNING id
       ), audited AS (
         INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
         SELECT $16,$17,$18,$19,'Update referral',$20,'server',$21 FROM saved RETURNING id
       ) SELECT id FROM saved`,
      [
        id, destination, clientType, trackingReference, releasedDate, followUpDate,
        responseStatus, responseDate, followUpCompletedDate, cssEnabled, cssCompletedDate,
        letterGenerated, clean(body.walkInName ?? existing.walkInName, 160) || null,
        clean(body.walkInAddress ?? existing.walkInAddress, 300) || null,
        clean(body.walkInContact ?? existing.walkInContact, 80) || null,
        `ref-aud-${crypto.randomUUID()}`, manilaNaiveTimestamp(),
        guarded.session.name, guarded.session.role, scoped.complaint.tracking_number,
        `Destination: ${destination}; response: ${responseStatus}; follow-up: ${followUpDate}`,
      ]
    );
  } catch (error) {
    console.error("Updating referral failed:", error);
    return kpDeny(500, "The referral could not be updated.");
  }
  return NextResponse.json({ ok: true, referral: await getReferralById(id) }, { headers: KP_NO_STORE });
}

export { handler as PATCH, handler as POST };
