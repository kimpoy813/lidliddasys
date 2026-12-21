import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  IDR_DISPOSITION_TYPES,
  IDR_HEARING_TERMS,
  IDR_OUTCOMES,
  IDR_STAGES,
  idrVenueRuleForFacts,
  isIdrVenueBasis,
  normalizeIdrVenueBasis,
  type IdrHearingType,
  type IdrOutcome,
  type IdrStage,
} from "@/lib/kp";
import { getIdrCaseById } from "@/lib/kp-repository";
import { getHearingById } from "@/lib/hearings";
import {
  clean,
  jsonBody,
  KP_NO_STORE,
  kpDeny,
  requireKpCapability,
  scopedComplaint,
  validDate,
} from "@/lib/kp-api";

export const dynamic = "force-dynamic";

async function handler(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_idr");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const existing = await getIdrCaseById(id);
  if (!existing) return kpDeny(404, "This IDR case is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, existing.complaintId, guarded.session);
  if ("response" in scoped) return scoped.response;
  let body: Record<string, unknown>;
  try { body = jsonBody(await request.json()); } catch { return kpDeny(400, "Invalid request body."); }

  const hearingType = (body.hearingType ?? existing.hearingType) as IdrHearingType;
  const stage = (body.stage ?? existing.stage) as IdrStage;
  const outcome = (body.outcome ?? existing.outcome) as IdrOutcome;
  if (!Object.prototype.hasOwnProperty.call(IDR_HEARING_TERMS, hearingType)) return kpDeny(400, "Unknown IDR hearing type.");
  if (!IDR_STAGES.includes(stage)) return kpDeny(400, "Unknown IDR stage.");
  if (!IDR_OUTCOMES.includes(outcome)) return kpDeny(400, "Unknown IDR outcome.");
  const community = clean(body.community ?? existing.community, 200);
  const tribe = clean(body.tribe ?? existing.tribe, 200);
  const ancestralDomain = clean(body.ancestralDomain ?? existing.ancestralDomain, 300);
  const venueBasis = normalizeIdrVenueBasis(clean(body.venueBasis ?? existing.venueBasis, 500));
  const existingVenueDetails = existing.venueDetails;
  const rawVenueDetails = body.venueDetails === undefined ? existingVenueDetails : jsonBody(body.venueDetails);
  const sameTribe = body.sameTribe ?? rawVenueDetails.sameTribe ?? existingVenueDetails.sameTribe;
  const sameDomain = body.sameDomain ?? rawVenueDetails.sameDomain ?? existingVenueDetails.sameDomain;
  if (!community || !tribe || !ancestralDomain || !venueBasis) return kpDeny(400, "Community, tribe, ancestral domain, and venue basis are required.");
  if (!isIdrVenueBasis(venueBasis)) return kpDeny(400, "Choose one of the exact IDR venue rules.");
  if (typeof sameTribe !== "boolean" || typeof sameDomain !== "boolean") {
    return kpDeny(400, "Record whether the parties are from the same tribe and ancestral domain.");
  }
  if (venueBasis !== idrVenueRuleForFacts(sameTribe, sameDomain)) {
    return kpDeny(400, "The selected IDR venue rule does not match the recorded tribe and domain facts.");
  }
  const venueDetails = {
    sameTribe,
    sameDomain,
    location: clean(rawVenueDetails.location, 300) || undefined,
    notes: clean(rawVenueDetails.notes, 1000) || undefined,
  };
  const venueChanged = venueBasis !== existing.venueBasis || JSON.stringify(venueDetails) !== JSON.stringify({
    sameTribe: existingVenueDetails.sameTribe,
    sameDomain: existingVenueDetails.sameDomain,
    location: existingVenueDetails.location,
    notes: existingVenueDetails.notes,
  });
  if (venueChanged && body.venueAttested !== true) {
    return kpDeny(400, "Staff must attest to any changed IDR venue basis or venue facts.");
  }
  if (body.venueAttested === false && !venueChanged) {
    return kpDeny(400, "The venue attestation cannot be withdrawn while retaining this basis.");
  }
  const elders = Array.isArray(body.elders)
    ? body.elders.filter((value): value is string => typeof value === "string").map((value) => clean(value, 160)).filter(Boolean).slice(0, 30)
    : existing.elders;
  const monitoringNotes = body.monitoringNotes === null ? undefined : clean(body.monitoringNotes ?? existing.monitoringNotes, 2000) || undefined;
  const settlementDate = body.settlementDate === null ? undefined : validDate(body.settlementDate) ? body.settlementDate : existing.settlementDate;
  const finalOutcomeDate = body.finalOutcomeDate === null ? undefined : validDate(body.finalOutcomeDate) ? body.finalOutcomeDate : existing.finalOutcomeDate;
  if (body.settlementDate && !validDate(body.settlementDate)) return kpDeny(400, "Invalid settlement date.");
  if (body.finalOutcomeDate && !validDate(body.finalOutcomeDate)) return kpDeny(400, "Invalid outcome date.");

  const rawEvent = body.event === undefined ? undefined : jsonBody(body.event);
  const hasEvent = Boolean(rawEvent && Object.keys(rawEvent).length);
  let eventDate: string | undefined;
  let term = "";
  let hearingId: string | undefined;
  let dispositionType: string | undefined;
  let dispositionNotes: string | undefined;
  if (hasEvent) {
    eventDate = validDate(rawEvent!.eventDate) ? rawEvent!.eventDate as string : undefined;
    if (!eventDate) return kpDeny(400, "An IDR hearing event needs a valid date.");
    term = clean(rawEvent!.term, 200);
    if (!IDR_HEARING_TERMS[hearingType].includes(term as never)) return kpDeny(400, "Choose an exact hearing term for the selected IDR process.");
    hearingId = typeof rawEvent!.hearingId === "string" && rawEvent!.hearingId ? rawEvent!.hearingId : undefined;
    if (hearingId) {
      const hearing = await getHearingById(hearingId);
      if (!hearing || hearing.complaintId !== existing.complaintId) return kpDeny(400, "The hearing does not belong to this complaint.");
      if (hearing.idrCaseId && hearing.idrCaseId !== id) return kpDeny(409, "That hearing is linked to another IDR case.");
      if (hearing.kpCaseId) return kpDeny(409, "A KP-linked hearing cannot also be used as an IDR hearing event.");
    }
    dispositionType = clean(rawEvent!.dispositionType, 80) || undefined;
    dispositionNotes = clean(rawEvent!.dispositionNotes, 1000) || undefined;
    if (dispositionType) {
      if (!IDR_DISPOSITION_TYPES.includes(dispositionType as never)) return kpDeny(400, "Choose an elder-decided disposition type.");
      if (rawEvent!.elderAttested !== true || !dispositionNotes) return kpDeny(400, "Record only an elder-attested disposition with its actual notes.");
    }
  }
  const sequence = hasEvent ? existing.events.reduce((maximum, event) => Math.max(maximum, event.sequence), 0) + 1 : 0;
  const timestamp = new Date().toISOString();
  try {
    const rows = (await sql`
      WITH updated AS (
        UPDATE idr_cases SET community=${community}, tribe=${tribe}, ancestral_domain=${ancestralDomain},
          tribal_leader=${clean(body.tribalLeader ?? existing.tribalLeader, 160) || null},
          ipo_president=${clean(body.ipoPresident ?? existing.ipoPresident, 160) || null},
          documenter=${clean(body.documenter ?? existing.documenter, 160) || null},
          elders=${JSON.stringify(elders)}::jsonb, venue_basis=${venueBasis}, venue_details=${JSON.stringify(venueDetails)}::jsonb,
          hearing_type=${hearingType}, stage=${stage}, outcome=${outcome}, monitoring_notes=${monitoringNotes ?? null},
          settlement_date=${settlementDate ?? null}::date, final_outcome_date=${finalOutcomeDate ?? null}::date,
          updated_at=NOW() WHERE id=${id} RETURNING id
      ), linked_hearing AS (
        UPDATE hearings SET idr_case_id=${id}, updated_at=NOW()
        WHERE ${hearingId ?? ""} <> '' AND id=${hearingId ?? null} AND complaint_id=${existing.complaintId}
          AND (idr_case_id IS NULL OR idr_case_id=${id})
        RETURNING id, complaint_id
      ), private_hearing AS (
        UPDATE timeline_entries t
           SET staff_only = TRUE
          FROM linked_hearing l
         WHERE t.complaint_id = l.complaint_id
           AND (
             t.hearing_id = l.id
             OR (t.hearing_id IS NULL AND t.title IN (
               'Hearing scheduled', 'Hearing rescheduled',
               'Hearing conducted', 'Hearing cancelled'
             ))
           )
        RETURNING t.id
      ), private_notifications AS (
        UPDATE notifications n
           SET staff_only = TRUE
          FROM linked_hearing l
         WHERE n.complaint_id = l.complaint_id AND n.type = 'hearing'
           AND (n.hearing_id = l.id OR n.hearing_id IS NULL)
        RETURNING n.id
      ), event AS (
        INSERT INTO idr_hearing_events (
          id, idr_case_id, hearing_id, sequence, term, event_date, notes,
          disposition_type, disposition_notes, created_by
        ) SELECT ${`idr-evt-${randomUUID()}`}, id, ${hearingId ?? null}, ${sequence}, ${term || null},
               ${eventDate ?? null}::date, ${hasEvent ? clean(rawEvent!.notes, 2000) || null : null},
               ${dispositionType ?? null}, ${dispositionNotes ?? null}, ${guarded.session.userId}
        FROM updated WHERE ${hasEvent} RETURNING id
      ), audited AS (
        INSERT INTO audit_trail (id,timestamp,actor,role,action,target,ip_address,details)
        SELECT ${`aud-${randomUUID()}`}, ${timestamp.slice(0, 16).replace("T", " ")}, ${guarded.session.name},
               ${guarded.session.role}, 'Update IDR case', ${scoped.complaint.tracking_number}, 'server',
               ${`IDR case ${id}; stage ${stage}; outcome ${outcome}`} FROM updated RETURNING id
      ) SELECT id FROM updated
    `) as Array<{ id: string }>;
    if (!rows[0]) return kpDeny(404, "This IDR case is unavailable.");
  } catch (error) {
    console.error("Updating IDR case failed:", error);
    return kpDeny(500, "The IDR case could not be updated.");
  }
  return NextResponse.json({ ok: true, idrCase: await getIdrCaseById(id) }, { headers: KP_NO_STORE });
}

export { handler as PATCH, handler as POST };
