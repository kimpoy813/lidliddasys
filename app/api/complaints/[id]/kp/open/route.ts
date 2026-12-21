import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  KP_DISPUTE_CLASSES,
  KP_VENUE_BASES,
  type KpDisputeClass,
  type KpVenueBasis,
} from "@/lib/kp";
import {
  getKpCaseForComplaint,
  getKpScreeningForComplaint,
  newKpId,
} from "@/lib/kp-repository";
import {
  clean,
  dateOnly,
  jsonBody,
  KP_NO_STORE,
  kpDeny,
  requireKpCapability,
  scopedComplaint,
  validDate,
  type ScopedComplaintRow,
} from "@/lib/kp-api";
import type { SessionUser } from "@/lib/session-server";

export const dynamic = "force-dynamic";

type Sql = NonNullable<ReturnType<typeof getSql>>;

interface PersonInput {
  personId?: string;
  name?: string;
  address?: string;
  details?: string;
}

/** Reuse a structured complaint person or create one without creating an account. */
async function ensurePerson(
  sql: Sql,
  complaint: ScopedComplaintRow,
  input: PersonInput,
  session: SessionUser,
  involvement: "Person complained against" | "Other involved person"
): Promise<string> {
  if (input.personId) {
    const rows = (await sql.query(
      `SELECT id FROM complaint_persons WHERE id = $1 AND complaint_id = $2`,
      [input.personId, complaint.id]
    )) as Array<{ id: string }>;
    if (!rows[0]) throw new Error("A selected person does not belong to this complaint.");
    return rows[0].id;
  }
  const name = clean(input.name, 160);
  if (!name) throw new Error("Enter the person's name or select a structured person.");
  const address = clean(input.address, 300);
  const details = clean(input.details, 500);
  if (involvement === "Other involved person") {
    const existing = (await sql.query(
      `SELECT id FROM complaint_persons
        WHERE complaint_id = $1 AND name = $2 AND involvement = 'Other involved person'
        ORDER BY created_at LIMIT 1`,
      [complaint.id, name]
    )) as Array<{ id: string }>;
    if (existing[0]) return existing[0].id;
  }
  const personId = `per-${crypto.randomUUID()}`;
  await sql.query(
    `WITH inserted AS (
       INSERT INTO complaint_persons (id, complaint_id, name, address, involvement, details)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
     ), audited AS (
       INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
       SELECT $7, $8, $9, $10, 'Link structured person to KP case', $11, 'server', $12
       FROM inserted RETURNING id
     ) SELECT id FROM inserted`,
    [
      personId,
      complaint.id,
      name,
      address || null,
      involvement,
      details || null,
      `per-aud-${crypto.randomUUID()}`,
      new Date().toISOString().slice(0, 16).replace("T", " "),
      session.name,
      session.role,
      complaint.tracking_number,
      `Structured ${involvement.toLowerCase()} person linked; no user account created`,
    ]
  );
  return personId;
}

function venueDetails(value: unknown): Record<string, unknown> {
  const input = jsonBody(value);
  const output: Record<string, unknown> = {};
  for (const key of ["propertyBarangays", "respondentBarangays"] as const) {
    if (Array.isArray(input[key])) {
      output[key] = input[key].filter((item): item is string => typeof item === "string").map((item) => clean(item, 160)).slice(0, 30);
    }
  }
  for (const key of ["greaterPortionBarangay", "workplaceOrSchoolBarangay", "notes"] as const) {
    const text = clean(input[key], 500);
    if (text) output[key] = text;
  }
  return output;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireKpCapability("manage_kp_cases");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try {
    body = jsonBody(await request.json());
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  const complaint = scoped.complaint;
  if (complaint.status === "Resolved" || complaint.status === "Closed" || complaint.status === "Rejected") {
    return kpDeny(409, "A resolved or closed complaint cannot be reopened as a KP case.");
  }
  if (await getKpCaseForComplaint(id)) return kpDeny(409, "A KP case is already open for this complaint.");
  const screening = await getKpScreeningForComplaint(id);
  if (!screening?.covered || !screening.staffAttested || screening.sensitive) {
    return kpDeny(409, "Complete an attested covered screening before opening a KP case.");
  }
  if (body.venueAttested !== true) {
    return kpDeny(400, "Staff must attest to the KP venue basis and venue facts.");
  }

  const barangayCaseNo = clean(body.barangayCaseNo, 120);
  const natureFor = clean(body.natureFor, 500);
  const disputeClass = body.disputeClass as KpDisputeClass;
  const venueBasis = body.venueBasis as KpVenueBasis;
  const filedDate = body.filedDate === undefined ? dateOnly(complaint.date_filed) : body.filedDate;
  if (!barangayCaseNo || !natureFor) return kpDeny(400, "Barangay Case No. and the nature of the dispute are required.");
  if (!KP_DISPUTE_CLASSES.includes(disputeClass)) return kpDeny(400, "Choose Criminal, Civil, or Others.");
  if (!KP_VENUE_BASES.includes(venueBasis)) return kpDeny(400, "Choose an attested venue basis.");
  if (!validDate(filedDate)) return kpDeny(400, "Enter a valid filing date.");

  const rawRespondents = Array.isArray(body.respondents) ? body.respondents : [];
  const respondentIds = Array.isArray(body.respondentPersonIds)
    ? body.respondentPersonIds.filter((value): value is string => typeof value === "string")
    : [];
  if (!rawRespondents.length && !respondentIds.length) {
    return kpDeny(400, "Add at least one respondent through the structured persons list.");
  }
  try {
    const complainantInput: PersonInput = typeof body.complainantPersonId === "string"
      ? { personId: body.complainantPersonId }
      : { name: complaint.complainant_name, address: complaint.complainant_address };
    const complainantPersonId = await ensurePerson(
      sql,
      complaint,
      complainantInput,
      guarded.session,
      "Other involved person"
    );
    const respondentPersonIds: string[] = [];
    for (const value of respondentIds) {
      respondentPersonIds.push(await ensurePerson(sql, complaint, { personId: value }, guarded.session, "Person complained against"));
    }
    for (const value of rawRespondents.slice(0, 30)) {
      const input = jsonBody(value) as PersonInput;
      respondentPersonIds.push(await ensurePerson(sql, complaint, input, guarded.session, "Person complained against"));
    }
    const uniqueRespondents = [...new Set(respondentPersonIds)];
    if (!uniqueRespondents.length || uniqueRespondents.includes(complainantPersonId)) {
      return kpDeny(400, "Complainant and respondent person links must be different.");
    }
    const links = [
      { person_id: complainantPersonId, side: "Complainant" },
      ...uniqueRespondents.map((person_id) => ({ person_id, side: "Respondent" })),
    ];
    const caseId = newKpId("kp");
    const details = venueDetails(body.venueDetails);
    const screeningJson = JSON.stringify({
      covered: true,
      staffAttested: true,
      exclusionCodes: screening.exclusionCodes,
    });
    const rows = (await sql`
      WITH inserted AS (
        INSERT INTO kp_cases (
          id, complaint_id, barangay_id, barangay_case_no, nature_for, dispute_class,
          stage, outcome, venue_basis, screening, venue_details, filed_date, created_by
        ) SELECT
          ${caseId}, ${id}, ${complaint.barangay_id}, ${barangayCaseNo}, ${natureFor}, ${disputeClass},
          'Filed', 'Pending', ${venueBasis}, ${screeningJson}::jsonb, ${JSON.stringify(details)}::jsonb,
          ${filedDate}::date, ${guarded.session.userId}
        WHERE EXISTS (
          SELECT 1 FROM complaints c
          WHERE c.id = ${id} AND c.status NOT IN ('Resolved', 'Closed', 'Rejected')
            AND (${guarded.session.role} = 'super_admin' OR c.barangay_id = ${guarded.session.barangayId ?? null})
        ) RETURNING id
      ), saved_screening AS (
        INSERT INTO kp_screenings (
          complaint_id, barangay_id, covered, sensitive, exclusion_codes, staff_attested,
          attested_at, created_by, updated_at
        ) SELECT ${id}, ${complaint.barangay_id}, TRUE, FALSE, '[]'::jsonb, TRUE, NOW(), ${guarded.session.userId}, NOW()
        FROM inserted
        ON CONFLICT (complaint_id) DO UPDATE SET
          covered = TRUE, sensitive = FALSE, exclusion_codes = '[]'::jsonb,
          staff_attested = TRUE, attested_at = NOW(), updated_at = NOW()
        RETURNING complaint_id
      ), linked AS (
        INSERT INTO kp_case_persons (kp_case_id, complaint_person_id, side)
        SELECT ${caseId}, p.person_id, p.side
        FROM jsonb_to_recordset(${JSON.stringify(links)}::jsonb) AS p(person_id TEXT, side TEXT)
        JOIN complaint_persons cp ON cp.id = p.person_id AND cp.complaint_id = ${id}
        CROSS JOIN inserted
        ON CONFLICT DO NOTHING RETURNING kp_case_id
      ), event AS (
        INSERT INTO kp_stage_events (id, kp_case_id, stage, event_date, title, created_by)
        SELECT ${`evt-${crypto.randomUUID()}`}, id, 'Filed', ${filedDate}::date, 'KP case filed', ${guarded.session.userId}
        FROM inserted RETURNING id
      ), changed AS (
        UPDATE complaints c SET status = 'In Progress', updated_at = ${new Date().toISOString().slice(0, 10)}
        FROM inserted WHERE c.id = ${id} RETURNING c.id
      ), timeline AS (
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role, staff_only)
        SELECT ${`tl-${crypto.randomUUID()}`}, id, ${new Date().toISOString()}, 'In Progress',
               'KP case opened', ${`Barangay Case No. ${barangayCaseNo}; stage Filed.`},
               ${guarded.session.name}, ${guarded.session.role}, TRUE
        FROM changed RETURNING id
      ), audited AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${crypto.randomUUID()}`}, ${new Date().toISOString().slice(0, 16).replace("T", " ")},
               ${guarded.session.name}, ${guarded.session.role}, 'Open KP case', ${complaint.tracking_number},
               'server', ${`Barangay Case No. ${barangayCaseNo}; complaint ${id}`}
        FROM inserted RETURNING id
      ) SELECT id FROM inserted
    `) as Array<{ id: string }>;
    if (!rows[0]) return kpDeny(409, "The KP case could not be opened for this complaint.");
    return NextResponse.json({ ok: true, kpCaseId: caseId, complaintId: id, status: "In Progress" }, { headers: KP_NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The KP case could not be opened.";
    if (/person|respondent|Complainant/i.test(message)) return kpDeny(400, message);
    console.error("Opening KP case failed:", error);
    return kpDeny(500, "The KP case could not be opened.");
  }
}
