import { manilaNaiveTimestamp } from "@/lib/manila-date";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  KP_DISPUTE_CLASSES,
  KP_OUTCOMES,
  KP_SETTLEMENT_METHODS,
  KP_STAGES,
  KP_VENUE_BASES,
  type KpDisputeClass,
  type KpOutcome,
  type KpStage,
  type KpSettlementMethod,
  type KpVenueBasis,
} from "@/lib/kp";
import { getKpCaseById } from "@/lib/kp-repository";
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

async function handler(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireKpCapability("manage_kp_cases");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const existing = await getKpCaseById(id);
  if (!existing) return kpDeny(404, "This KP case is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, existing.complaintId, guarded.session);
  if ("response" in scoped) return scoped.response;

  let body: Record<string, unknown>;
  try {
    body = jsonBody(await request.json());
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  if (body.staffAttested !== true) {
    return kpDeny(400, "Staff must confirm and attest to the KP update.");
  }
  const stage = (body.stage ?? existing.stage) as KpStage;
  const outcome = (body.outcome ?? existing.outcome) as KpOutcome;
  const disputeClass = (body.disputeClass ?? existing.disputeClass) as KpDisputeClass;
  const venueBasis = (body.venueBasis ?? existing.venueBasis) as KpVenueBasis;
  const settlementMethod = (body.settlementMethod ?? existing.settlementMethod) as KpSettlementMethod | undefined;
  if (!KP_STAGES.includes(stage)) return kpDeny(400, "Unknown KP stage.");
  if (!KP_OUTCOMES.includes(outcome)) return kpDeny(400, "Unknown KP outcome.");
  if (!KP_DISPUTE_CLASSES.includes(disputeClass)) return kpDeny(400, "Unknown nature of dispute.");
  if (!KP_VENUE_BASES.includes(venueBasis)) return kpDeny(400, "Unknown venue basis.");
  if (outcome === "Settled" && (!settlementMethod || !KP_SETTLEMENT_METHODS.includes(settlementMethod))) {
    return kpDeny(400, "Record Mediation, Conciliation, or Arbitration for a settled case.");
  }
  const barangayCaseNo = clean(body.barangayCaseNo ?? existing.barangayCaseNo, 120);
  const natureFor = clean(body.natureFor ?? existing.natureFor, 500);
  if (!barangayCaseNo || !natureFor) return kpDeny(400, "Barangay Case No. and nature are required.");
  const settlementDate = body.settlementDate === null
    ? undefined
    : validDate(body.settlementDate)
      ? body.settlementDate
      : existing.settlementDate;
  const finalOutcomeDate = body.finalOutcomeDate === null
    ? undefined
    : validDate(body.finalOutcomeDate)
      ? body.finalOutcomeDate
      : existing.finalOutcomeDate;
  if (body.settlementDate && !validDate(body.settlementDate)) return kpDeny(400, "Invalid settlement date.");
  if (body.finalOutcomeDate && !validDate(body.finalOutcomeDate)) return kpDeny(400, "Invalid outcome date.");
  const monitoringNotes = body.monitoringNotes === null
    ? undefined
    : clean(body.monitoringNotes ?? existing.monitoringNotes, 2000) || undefined;
  const rawVenue = body.venueDetails === undefined ? existing.venueDetails : jsonBody(body.venueDetails);
  const venueDetails = JSON.stringify(rawVenue).length > 10000 ? existing.venueDetails : rawVenue;

  const rawEvent = body.event === undefined ? undefined : jsonBody(body.event);
  const hasEvent = Boolean(rawEvent && Object.keys(rawEvent).length);
  const eventDate = hasEvent && validDate(rawEvent!.eventDate) ? rawEvent!.eventDate as string : undefined;
  if (hasEvent && !eventDate) return kpDeny(400, "A stage event needs a valid date.");
  const eventStage = hasEvent ? ((rawEvent!.stage as KpStage | undefined) ?? stage) : stage;
  if (!KP_STAGES.includes(eventStage)) return kpDeny(400, "Unknown stage event.");
  const eventTitle = hasEvent ? clean(rawEvent!.title, 200) || `KP stage: ${eventStage}` : "";
  const eventNotes = hasEvent ? clean(rawEvent!.notes, 2000) || undefined : undefined;
  const hearingId = hasEvent && typeof rawEvent!.hearingId === "string" ? rawEvent!.hearingId : undefined;
  if (hearingId) {
    const hearing = await getHearingById(hearingId);
    if (!hearing || hearing.complaintId !== existing.complaintId) {
      return kpDeny(400, "The hearing does not belong to this complaint.");
    }
    if (hearing.kpCaseId && hearing.kpCaseId !== id) {
      return kpDeny(409, "That hearing is linked to another KP case.");
    }
    if (hearing.idrCaseId) {
      return kpDeny(409, "A KP stage event cannot reuse an IDR-linked hearing.");
    }
  }

  try {
    const rows = (await sql`
      WITH updated AS (
        UPDATE kp_cases SET
          barangay_case_no = ${barangayCaseNo}, nature_for = ${natureFor}, dispute_class = ${disputeClass},
          stage = ${stage}, outcome = ${outcome}, settlement_method = ${settlementMethod ?? null},
          venue_basis = ${venueBasis}, venue_details = ${JSON.stringify(venueDetails)}::jsonb,
          monitoring_notes = ${monitoringNotes ?? null}, settlement_date = ${settlementDate ?? null}::date,
          final_outcome_date = ${finalOutcomeDate ?? null}::date, updated_at = NOW()
        WHERE id = ${id} AND barangay_id = ${existing.barangayId} RETURNING id
      ), linked_hearing AS (
        UPDATE hearings SET kp_case_id = ${id}, kp_stage = ${eventStage}, updated_at = NOW()
        WHERE ${hearingId ?? ""} <> '' AND id = ${hearingId ?? null}
          AND complaint_id = ${existing.complaintId}
          AND (kp_case_id IS NULL OR kp_case_id = ${id})
        RETURNING id, complaint_id
      ), private_hearing AS (
        UPDATE timeline_entries t
           SET staff_only = TRUE
          FROM linked_hearing l
         WHERE t.complaint_id = l.complaint_id
           AND (
             t.hearing_id = l.id
             -- Rows written before hearing_id existed cannot be attributed
             -- safely. Hide those legacy hearing events when any hearing on
             -- this complaint becomes private; new ordinary events have their
             -- own hearing_id and remain independently visible.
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
           AND (
             n.hearing_id = l.id
             OR (n.hearing_id IS NULL AND n.type = 'hearing')
           )
        RETURNING n.id
      ), event AS (
        INSERT INTO kp_stage_events (id, kp_case_id, hearing_id, stage, event_date, title, notes, created_by)
        SELECT ${`evt-${crypto.randomUUID()}`}, id, ${hearingId ?? null}, ${eventStage},
               ${eventDate ?? null}::date, ${eventTitle || null}, ${eventNotes ?? null}, ${guarded.session.userId}
        FROM updated WHERE ${hasEvent} RETURNING id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role, staff_only)
        SELECT ${`tl-${crypto.randomUUID()}`}, ${existing.complaintId}, ${new Date().toISOString()},
               ${["Submitted", "Under Review", "In Progress", "Resolved"].includes(scoped.complaint.status) ? scoped.complaint.status : "In Progress"},
               ${`KP stage updated: ${stage}`}, ${`Recorded outcome: ${outcome}; KP stage is not a complaint status.`},
               ${guarded.session.name}, ${guarded.session.role}, TRUE
        FROM updated RETURNING id
      ), audited AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${crypto.randomUUID()}`}, ${manilaNaiveTimestamp()},
               ${guarded.session.name}, ${guarded.session.role}, 'Update KP case', ${scoped.complaint.tracking_number},
               'server', ${`KP case ${id}; stage ${stage}; outcome ${outcome}`}
        FROM updated RETURNING id
      ) SELECT id FROM updated
    `) as Array<{ id: string }>;
    if (!rows[0]) return kpDeny(404, "This KP case is unavailable.");
    return NextResponse.json({ ok: true, kpCaseId: id, stage, outcome }, { headers: KP_NO_STORE });
  } catch (error) {
    console.error("Updating KP case failed:", error);
    return kpDeny(500, "The KP case could not be updated.");
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_kp_cases");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  const existing = await getKpCaseById(id);
  if (!existing) return kpDeny(404, "This KP case is unavailable.");
  const sql = getSql();
  if (!sql) return kpDeny(503, "The database is unavailable.");
  const scoped = await scopedComplaint(sql, existing.complaintId, guarded.session);
  if ("response" in scoped) return scoped.response;
  return NextResponse.json({ ok: true, kpCase: existing }, { headers: KP_NO_STORE });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return handler(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handler(request, context);
}
