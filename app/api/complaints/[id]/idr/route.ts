import { manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  IDR_HEARING_TERMS,
  idrVenueRuleForFacts,
  isIdrVenueBasis,
  normalizeIdrVenueBasis,
  type IdrHearingType,
} from "@/lib/kp";
import { getIdrCaseForComplaint, newKpId } from "@/lib/kp-repository";
import {
  clean,
  dateOnly,
  jsonBody,
  KP_NO_STORE,
  kpDeny,
  requireKpCapability,
  scopedComplaint,
  validDate,
} from "@/lib/kp-api";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_idr");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  return NextResponse.json({ ok: true, idrCase: await getIdrCaseForComplaint(id) }, { headers: KP_NO_STORE });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guarded = await requireKpCapability("manage_idr");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try { body = jsonBody(await request.json()); } catch { return kpDeny(400, "Invalid request body."); }
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  const complaint = scoped.complaint;
  if (["Resolved", "Closed", "Rejected"].includes(complaint.status)) return kpDeny(409, "A resolved or closed complaint cannot be reopened as an IDR case.");
  if (await getIdrCaseForComplaint(id)) return kpDeny(409, "An IDR case is already open for this complaint.");
  if (body.venueAttested !== true) return kpDeny(400, "Staff must attest to the IDR venue basis.");

  const community = clean(body.community, 200);
  const tribe = clean(body.tribe, 200);
  const ancestralDomain = clean(body.ancestralDomain, 300);
  const venueBasis = normalizeIdrVenueBasis(clean(body.venueBasis, 500));
  const rawVenueDetails = jsonBody(body.venueDetails);
  const sameTribe = body.sameTribe ?? rawVenueDetails.sameTribe;
  const sameDomain = body.sameDomain ?? rawVenueDetails.sameDomain;
  if (typeof sameTribe !== "boolean" || typeof sameDomain !== "boolean") {
    return kpDeny(400, "Record whether the parties are from the same tribe and ancestral domain.");
  }
  if (!isIdrVenueBasis(venueBasis)) return kpDeny(400, "Choose one of the exact IDR venue rules.");
  if (venueBasis !== idrVenueRuleForFacts(sameTribe, sameDomain)) {
    return kpDeny(400, "The selected IDR venue rule does not match the recorded tribe and domain facts.");
  }
  const venueDetails = {
    sameTribe,
    sameDomain,
    location: clean(rawVenueDetails.location, 300) || undefined,
    notes: clean(rawVenueDetails.notes, 1000) || undefined,
  };
  const hearingType = body.hearingType as IdrHearingType;
  const filedDate = body.filedDate === undefined ? dateOnly(complaint.date_filed) : body.filedDate;
  if (!community || !tribe || !ancestralDomain || !venueBasis) return kpDeny(400, "Community, tribe, ancestral domain, and venue basis are required.");
  if (!Object.prototype.hasOwnProperty.call(IDR_HEARING_TERMS, hearingType)) return kpDeny(400, "Choose Tongtongan/Sapit or Samo.");
  if (!validDate(filedDate)) return kpDeny(400, "Enter a valid filing date.");
  const elders = Array.isArray(body.elders)
    ? body.elders.filter((value): value is string => typeof value === "string").map((value) => clean(value, 160)).filter(Boolean).slice(0, 30)
    : [];
  const caseId = newKpId("idr");
  const timestamp = new Date().toISOString();
  try {
    const rows = (await sql`
      WITH inserted AS (
        INSERT INTO idr_cases (
          id, complaint_id, barangay_id, community, tribe, ancestral_domain,
          tribal_leader, ipo_president, documenter, elders, venue_basis, venue_details, hearing_type,
          stage, outcome, filed_date, created_by
        ) VALUES (
          ${caseId}, ${id}, ${complaint.barangay_id}, ${community}, ${tribe}, ${ancestralDomain},
          ${clean(body.tribalLeader, 160) || null}, ${clean(body.ipoPresident, 160) || null},
          ${clean(body.documenter, 160) || null}, ${JSON.stringify(elders)}::jsonb,
          ${venueBasis}, ${JSON.stringify(venueDetails)}::jsonb, ${hearingType}, 'Filed', 'Pending', ${filedDate}::date, ${guarded.session.userId}
        ) RETURNING id
      ), changed AS (
        UPDATE complaints SET status = 'In Progress', updated_at = ${manilaToday()}
        FROM inserted WHERE complaints.id = ${id} RETURNING complaints.id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role, staff_only)
        SELECT ${`tl-${randomUUID()}`}, changed.id, ${timestamp}, 'In Progress', 'IDR case opened',
               'Indigenous dispute resolution record opened; KP stage is not a complaint status.',
               ${guarded.session.name}, ${guarded.session.role}, TRUE FROM changed RETURNING id
      ), audited AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${manilaNaiveTimestamp()},
               ${guarded.session.name}, ${guarded.session.role}, 'Open IDR case', ${complaint.tracking_number},
               'server', ${`IDR case ${caseId}; hearing type ${hearingType}`} FROM inserted RETURNING id
      ) SELECT id FROM inserted
    `) as Array<{ id: string }>;
    if (!rows[0]) return kpDeny(409, "The IDR case could not be opened.");
  } catch (error) {
    console.error("Opening IDR case failed:", error);
    return kpDeny(500, "The IDR case could not be opened.");
  }
  return NextResponse.json({ ok: true, idrCase: await getIdrCaseForComplaint(id) }, { headers: KP_NO_STORE, status: 201 });
}
