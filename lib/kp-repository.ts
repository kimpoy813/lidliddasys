import { manilaDateOnlyOf, manilaNaiveTimestamp } from "./manila-date";
import { randomUUID } from "node:crypto";
import { getSql } from "@/lib/db";
import { normalizeIdrVenueBasis } from "@/lib/kp";
import type { SessionUser } from "@/lib/session-server";
import type {
  IdrDispositionType,
  IdrHearingType,
  IdrOutcome,
  IdrStage,
  KpDisputeClass,
  KpOutcome,
  KpReportCase,
  KpStage,
  KpSettlementMethod,
  KpVenueBasis,
} from "@/lib/kp";

function dateOnly(value: unknown): string {
  // Date-only columns keep their calendar day (see manilaDateOnlyOf).
  return manilaDateOnlyOf(value);
}

function timestamp(value: unknown): string {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : String(value);
}

function jsonObject(value: unknown): Record<string, unknown> {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function jsonArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export interface KpPersonLink {
  complaintPersonId: string;
  side: "Complainant" | "Respondent";
  name?: string;
  address?: string;
  involvement?: string;
}

export interface KpStageEventRecord {
  id: string;
  kpCaseId: string;
  hearingId?: string;
  stage: KpStage;
  eventDate: string;
  title: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface PangkatMemberRecord {
  id: string;
  kpCaseId: string;
  luponMemberId: string;
  name: string;
  role: string;
  selectionDate: string;
}

export interface KpCaseRecord {
  id: string;
  complaintId: string;
  barangayId: string;
  barangayCaseNo: string;
  natureFor: string;
  disputeClass: KpDisputeClass;
  stage: KpStage;
  outcome: KpOutcome;
  settlementMethod?: KpSettlementMethod;
  venueBasis: KpVenueBasis;
  screening: Record<string, unknown>;
  venueDetails: Record<string, unknown>;
  monitoringNotes?: string;
  filedDate: string;
  settlementDate?: string;
  finalOutcomeDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  persons: KpPersonLink[];
  events: KpStageEventRecord[];
  pangkatMembers: PangkatMemberRecord[];
}

interface KpCaseRow {
  id: string;
  complaint_id: string;
  barangay_id: string;
  barangay_case_no: string;
  nature_for: string;
  dispute_class: string;
  stage: string;
  outcome: string;
  settlement_method: string | null;
  venue_basis: string;
  screening: unknown;
  venue_details: unknown;
  monitoring_notes: string | null;
  filed_date: unknown;
  settlement_date: unknown;
  final_outcome_date: unknown;
  created_by: string;
  created_at: unknown;
  updated_at: unknown;
}

const KP_CASE_SELECT = `SELECT id, complaint_id, barangay_id, barangay_case_no, nature_for,
  dispute_class, stage, outcome, settlement_method, venue_basis, screening, venue_details,
  monitoring_notes, filed_date, settlement_date, final_outcome_date, created_by, created_at, updated_at
  FROM kp_cases`;

function mapKpCase(row: KpCaseRow): KpCaseRecord {
  return {
    id: String(row.id),
    complaintId: String(row.complaint_id),
    barangayId: String(row.barangay_id),
    barangayCaseNo: row.barangay_case_no,
    natureFor: row.nature_for,
    disputeClass: row.dispute_class as KpDisputeClass,
    stage: row.stage as KpStage,
    outcome: row.outcome as KpOutcome,
    settlementMethod: (row.settlement_method as KpSettlementMethod | null) ?? undefined,
    venueBasis: row.venue_basis as KpVenueBasis,
    screening: jsonObject(row.screening),
    venueDetails: jsonObject(row.venue_details),
    monitoringNotes: row.monitoring_notes ?? undefined,
    filedDate: dateOnly(row.filed_date),
    settlementDate: row.settlement_date ? dateOnly(row.settlement_date) : undefined,
    finalOutcomeDate: row.final_outcome_date ? dateOnly(row.final_outcome_date) : undefined,
    createdBy: row.created_by,
    createdAt: timestamp(row.created_at),
    updatedAt: timestamp(row.updated_at),
    persons: [],
    events: [],
    pangkatMembers: [],
  };
}

async function attachKpCaseDetails(record: KpCaseRecord): Promise<KpCaseRecord> {
  const sql = getSql();
  if (!sql) return record;
  const [personRows, eventRows, pangkatRows] = await Promise.all([
    sql.query(
      `SELECT kp.complaint_person_id, kp.side, cp.name, cp.address, cp.involvement
         FROM kp_case_persons kp
         JOIN complaint_persons cp ON cp.id = kp.complaint_person_id
        WHERE kp.kp_case_id = $1 ORDER BY kp.side, cp.created_at, cp.id`,
      [record.id]
    ) as unknown as Promise<Array<{
      complaint_person_id: string; side: string; name: string | null; address: string | null; involvement: string;
    }>>,
    sql.query(
      `SELECT id, kp_case_id, hearing_id, stage, event_date, title, notes, created_by, created_at
         FROM kp_stage_events WHERE kp_case_id = $1 ORDER BY event_date, created_at, id`,
      [record.id]
    ) as unknown as Promise<Array<{
      id: string; kp_case_id: string; hearing_id: string | null; stage: string; event_date: unknown;
      title: string; notes: string | null; created_by: string; created_at: unknown;
    }>>,
    sql.query(
      `SELECT pm.id, pm.kp_case_id, pm.lupon_member_id, lm.name, pm.role, pm.selection_date
         FROM pangkat_members pm JOIN lupon_members lm ON lm.id = pm.lupon_member_id
        WHERE pm.kp_case_id = $1 ORDER BY pm.selection_date, pm.id`,
      [record.id]
    ) as unknown as Promise<Array<{
      id: string; kp_case_id: string; lupon_member_id: string; name: string; role: string; selection_date: unknown;
    }>>,
  ]);
  record.persons = personRows.map((row) => ({
    complaintPersonId: String(row.complaint_person_id),
    side: row.side as "Complainant" | "Respondent",
    name: row.name ?? undefined,
    address: row.address ?? undefined,
    involvement: row.involvement,
  }));
  record.events = eventRows.map((row) => ({
    id: String(row.id),
    kpCaseId: String(row.kp_case_id),
    hearingId: row.hearing_id ?? undefined,
    stage: row.stage as KpStage,
    eventDate: dateOnly(row.event_date),
    title: row.title,
    notes: row.notes ?? undefined,
    createdBy: row.created_by,
    createdAt: timestamp(row.created_at),
  }));
  record.pangkatMembers = pangkatRows.map((row) => ({
    id: String(row.id),
    kpCaseId: String(row.kp_case_id),
    luponMemberId: String(row.lupon_member_id),
    name: row.name,
    role: row.role,
    selectionDate: dateOnly(row.selection_date),
  }));
  return record;
}

export async function getKpCaseById(id: string): Promise<KpCaseRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(`${KP_CASE_SELECT} WHERE id = $1`, [id])) as KpCaseRow[];
    return rows[0] ? await attachKpCaseDetails(mapKpCase(rows[0])) : undefined;
  } catch {
    return undefined;
  }
}

export async function getKpCaseForComplaint(complaintId: string): Promise<KpCaseRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(`${KP_CASE_SELECT} WHERE complaint_id = $1`, [complaintId])) as KpCaseRow[];
    return rows[0] ? await attachKpCaseDetails(mapKpCase(rows[0])) : undefined;
  } catch {
    return undefined;
  }
}

export async function getKpCases(barangayId?: string): Promise<KpCaseRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `${KP_CASE_SELECT} ${barangayId ? "WHERE barangay_id = $1" : ""} ORDER BY filed_date DESC, created_at DESC`,
      barangayId ? [barangayId] : []
    )) as KpCaseRow[];
    return Promise.all(rows.map((row) => attachKpCaseDetails(mapKpCase(row))));
  } catch {
    return [];
  }
}

export interface KpScreeningRecord {
  complaintId: string;
  barangayId: string;
  covered: boolean;
  sensitive: boolean;
  exclusionCodes: string[];
  staffAttested: boolean;
  attestedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getKpScreeningForComplaint(complaintId: string): Promise<KpScreeningRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(
      `SELECT complaint_id, barangay_id, covered, sensitive, exclusion_codes, staff_attested,
              attested_at, created_by, created_at, updated_at
         FROM kp_screenings WHERE complaint_id = $1`,
      [complaintId]
    )) as Array<{
      complaint_id: string; barangay_id: string; covered: boolean; sensitive: boolean;
      exclusion_codes: unknown; staff_attested: boolean; attested_at: unknown; created_by: string;
      created_at: unknown; updated_at: unknown;
    }>;
    const row = rows[0];
    if (!row) return undefined;
    return {
      complaintId: row.complaint_id,
      barangayId: row.barangay_id,
      covered: Boolean(row.covered),
      sensitive: Boolean(row.sensitive),
      exclusionCodes: jsonArray<string>(row.exclusion_codes),
      staffAttested: Boolean(row.staff_attested),
      attestedAt: row.attested_at ? timestamp(row.attested_at) : undefined,
      createdBy: row.created_by,
      createdAt: timestamp(row.created_at),
      updatedAt: timestamp(row.updated_at),
    };
  } catch {
    return undefined;
  }
}

export interface LuponMemberRecord {
  id: string;
  barangayId: string;
  name: string;
  contact?: string;
  appointmentDate?: string;
  oathDate?: string;
  withdrawalDate?: string;
  withdrawalGrounds?: string;
  active: boolean;
  termEnds?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getLuponMembers(barangayId?: string): Promise<LuponMemberRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `SELECT id, barangay_id, name, contact, appointment_date, oath_date, withdrawal_date,
              withdrawal_grounds, active, term_ends, created_by, created_at, updated_at
         FROM lupon_members ${barangayId ? "WHERE barangay_id = $1" : ""}
        ORDER BY name, created_at`,
      barangayId ? [barangayId] : []
    )) as Array<{
      id: string; barangay_id: string; name: string; contact: string | null; appointment_date: unknown;
      oath_date: unknown; withdrawal_date: unknown; withdrawal_grounds: string | null; active: boolean;
      term_ends: unknown; created_by: string; created_at: unknown; updated_at: unknown;
    }>;
    return rows.map((row) => ({
      id: String(row.id), barangayId: row.barangay_id, name: row.name, contact: row.contact ?? undefined,
      appointmentDate: row.appointment_date ? dateOnly(row.appointment_date) : undefined,
      oathDate: row.oath_date ? dateOnly(row.oath_date) : undefined,
      withdrawalDate: row.withdrawal_date ? dateOnly(row.withdrawal_date) : undefined,
      withdrawalGrounds: row.withdrawal_grounds ?? undefined, active: Boolean(row.active),
      termEnds: row.term_ends ? dateOnly(row.term_ends) : undefined, createdBy: row.created_by,
      createdAt: timestamp(row.created_at), updatedAt: timestamp(row.updated_at),
    }));
  } catch {
    return [];
  }
}

export interface KpHolidayRecord {
  id: string;
  date: string;
  name: string;
  barangayId?: string;
  createdBy: string;
  createdAt: string;
}

export async function getKpHolidays(barangayId?: string): Promise<KpHolidayRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `SELECT id, holiday_date, name, barangay_id, created_by, created_at FROM kp_holidays
        ${barangayId ? "WHERE barangay_id IS NULL OR barangay_id = $1" : ""}
       ORDER BY holiday_date, name`,
      barangayId ? [barangayId] : []
    )) as Array<{ id: string; holiday_date: unknown; name: string; barangay_id: string | null; created_by: string; created_at: unknown }>;
    return rows.map((row) => ({
      id: String(row.id), date: dateOnly(row.holiday_date), name: row.name,
      barangayId: row.barangay_id ?? undefined, createdBy: row.created_by, createdAt: timestamp(row.created_at),
    }));
  } catch {
    return [];
  }
}

export interface ReferralRecord {
  id: string;
  complaintId: string;
  kpCaseId?: string;
  barangayId: string;
  destination: string;
  clientType: "WC" | "LC" | "PC" | "OC";
  trackingReference: string;
  releasedDate: string;
  letterGenerated: boolean;
  letterGeneratedAt?: string;
  letterTemplateStatus: string;
  responseStatus: string;
  responseDate?: string;
  followUpDate?: string;
  followUpCompletedDate?: string;
  cssEnabled: boolean;
  cssCompletedDate?: string;
  walkInName?: string;
  walkInAddress?: string;
  walkInContact?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const REFERRAL_SELECT = `SELECT id, complaint_id, kp_case_id, barangay_id, destination, client_type,
  tracking_reference, released_date, letter_generated, letter_generated_at, letter_template_status,
  response_status, response_date, follow_up_date, follow_up_completed_date, css_enabled, css_completed_date,
  walk_in_name, walk_in_address, walk_in_contact, created_by, created_at, updated_at FROM referrals`;

function mapReferral(row: Record<string, unknown>): ReferralRecord {
  return {
    id: String(row.id), complaintId: String(row.complaint_id),
    kpCaseId: (row.kp_case_id as string | null) ?? undefined, barangayId: String(row.barangay_id),
    destination: String(row.destination), clientType: row.client_type as ReferralRecord["clientType"],
    trackingReference: String(row.tracking_reference), releasedDate: dateOnly(row.released_date),
    letterGenerated: Boolean(row.letter_generated),
    letterGeneratedAt: row.letter_generated_at ? timestamp(row.letter_generated_at) : undefined,
    letterTemplateStatus: String(row.letter_template_status), responseStatus: String(row.response_status),
    responseDate: row.response_date ? dateOnly(row.response_date) : undefined,
    followUpDate: row.follow_up_date ? dateOnly(row.follow_up_date) : undefined,
    followUpCompletedDate: row.follow_up_completed_date ? dateOnly(row.follow_up_completed_date) : undefined,
    cssEnabled: Boolean(row.css_enabled), cssCompletedDate: row.css_completed_date ? dateOnly(row.css_completed_date) : undefined,
    walkInName: (row.walk_in_name as string | null) ?? undefined,
    walkInAddress: (row.walk_in_address as string | null) ?? undefined,
    walkInContact: (row.walk_in_contact as string | null) ?? undefined,
    createdBy: String(row.created_by), createdAt: timestamp(row.created_at), updatedAt: timestamp(row.updated_at),
  };
}

export async function getReferrals(barangayId?: string): Promise<ReferralRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `${REFERRAL_SELECT} ${barangayId ? "WHERE barangay_id = $1" : ""} ORDER BY released_date DESC, created_at DESC`,
      barangayId ? [barangayId] : []
    )) as Array<Record<string, unknown>>;
    return rows.map(mapReferral);
  } catch {
    return [];
  }
}

export async function getReferralById(id: string): Promise<ReferralRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(`${REFERRAL_SELECT} WHERE id = $1`, [id])) as Array<Record<string, unknown>>;
    return rows[0] ? mapReferral(rows[0]) : undefined;
  } catch {
    return undefined;
  }
}

export async function getReferralsForComplaint(complaintId: string): Promise<ReferralRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(`${REFERRAL_SELECT} WHERE complaint_id = $1 ORDER BY released_date DESC`, [complaintId])) as Array<Record<string, unknown>>;
    return rows.map(mapReferral);
  } catch {
    return [];
  }
}

export interface IdrHearingEventRecord {
  id: string;
  idrCaseId: string;
  hearingId?: string;
  sequence: number;
  term: string;
  eventDate: string;
  notes?: string;
  dispositionType?: IdrDispositionType;
  dispositionNotes?: string;
  createdBy: string;
  createdAt: string;
}

export interface IdrCaseRecord {
  id: string;
  complaintId: string;
  barangayId: string;
  community: string;
  tribe: string;
  ancestralDomain: string;
  tribalLeader?: string;
  ipoPresident?: string;
  documenter?: string;
  elders: string[];
  venueBasis: string;
  venueDetails: Record<string, unknown>;
  hearingType: IdrHearingType;
  stage: IdrStage;
  outcome: IdrOutcome;
  monitoringNotes?: string;
  filedDate: string;
  settlementDate?: string;
  finalOutcomeDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  events: IdrHearingEventRecord[];
}

export async function getIdrCaseForComplaint(complaintId: string): Promise<IdrCaseRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(
      `SELECT id, complaint_id, barangay_id, community, tribe, ancestral_domain, tribal_leader,
              ipo_president, documenter, elders, venue_basis, venue_details, hearing_type, stage, outcome,
              monitoring_notes, filed_date, settlement_date, final_outcome_date, created_by, created_at, updated_at
         FROM idr_cases WHERE complaint_id = $1`,
      [complaintId]
    )) as Array<Record<string, unknown>>;
    const row = rows[0];
    if (!row) return undefined;
    const events = (await sql.query(
      `SELECT id, idr_case_id, hearing_id, sequence, term, event_date, notes, disposition_type,
              disposition_notes, created_by, created_at
         FROM idr_hearing_events WHERE idr_case_id = $1 ORDER BY sequence, event_date, id`,
      [String(row.id)]
    )) as Array<Record<string, unknown>>;
    return {
      id: String(row.id), complaintId: String(row.complaint_id), barangayId: String(row.barangay_id),
      community: String(row.community), tribe: String(row.tribe), ancestralDomain: String(row.ancestral_domain),
      tribalLeader: (row.tribal_leader as string | null) ?? undefined,
      ipoPresident: (row.ipo_president as string | null) ?? undefined,
      documenter: (row.documenter as string | null) ?? undefined,
      elders: jsonArray<string>(row.elders), venueBasis: normalizeIdrVenueBasis(String(row.venue_basis)),
      venueDetails: jsonObject(row.venue_details),
      hearingType: row.hearing_type as IdrHearingType, stage: row.stage as IdrStage, outcome: row.outcome as IdrOutcome,
      monitoringNotes: (row.monitoring_notes as string | null) ?? undefined,
      filedDate: dateOnly(row.filed_date), settlementDate: row.settlement_date ? dateOnly(row.settlement_date) : undefined,
      finalOutcomeDate: row.final_outcome_date ? dateOnly(row.final_outcome_date) : undefined,
      createdBy: String(row.created_by), createdAt: timestamp(row.created_at), updatedAt: timestamp(row.updated_at),
      events: events.map((event) => ({
        id: String(event.id), idrCaseId: String(event.idr_case_id), hearingId: (event.hearing_id as string | null) ?? undefined,
        sequence: Number(event.sequence), term: String(event.term), eventDate: dateOnly(event.event_date),
        notes: (event.notes as string | null) ?? undefined,
        dispositionType: (event.disposition_type as IdrDispositionType | null) ?? undefined,
        dispositionNotes: (event.disposition_notes as string | null) ?? undefined,
        createdBy: String(event.created_by), createdAt: timestamp(event.created_at),
      })),
    };
  } catch {
    return undefined;
  }
}

export async function getIdrCaseById(id: string): Promise<IdrCaseRecord | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  try {
    const rows = (await sql.query(`SELECT complaint_id FROM idr_cases WHERE id = $1`, [id])) as Array<{ complaint_id: string }>;
    return rows[0] ? getIdrCaseForComplaint(rows[0].complaint_id) : undefined;
  } catch {
    return undefined;
  }
}

export async function getIdrCases(barangayId?: string): Promise<IdrCaseRecord[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `SELECT complaint_id FROM idr_cases ${barangayId ? "WHERE barangay_id = $1" : ""} ORDER BY filed_date DESC`,
      barangayId ? [barangayId] : []
    )) as Array<{ complaint_id: string }>;
    const cases = await Promise.all(rows.map((row) => getIdrCaseForComplaint(row.complaint_id)));
    return cases.filter((record): record is IdrCaseRecord => Boolean(record));
  } catch {
    return [];
  }
}

/** Report rows are deliberately sourced only from kp_cases. */
export async function getKpReportCases(barangayId?: string): Promise<KpReportCase[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `SELECT k.id, k.barangay_id, b.name AS barangay_name, k.filed_date, k.dispute_class,
              k.outcome, k.settlement_method
         FROM kp_cases k JOIN barangays b ON b.id = k.barangay_id
        ${barangayId ? "WHERE k.barangay_id = $1" : ""}
       ORDER BY k.filed_date, k.id`,
      barangayId ? [barangayId] : []
    )) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id), barangayId: String(row.barangay_id), barangayName: String(row.barangay_name),
      filedDate: dateOnly(row.filed_date), disputeClass: row.dispute_class as KpDisputeClass,
      outcome: row.outcome as KpOutcome, settlementMethod: (row.settlement_method as KpSettlementMethod | null) ?? undefined,
    }));
  } catch {
    return [];
  }
}

export function mayAccessKpBarangay(session: SessionUser | null, barangayId: string): boolean {
  if (!session) return false;
  if (session.role === "super_admin") return true;
  return session.role === "barangay_admin" && session.barangayId === barangayId;
}

export function newKpId(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

/** A single audit helper used by every KP/IDR write route. */
export async function auditKpWrite(input: {
  actor: SessionUser;
  action: string;
  target: string;
  details: string;
}): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("The database is unavailable.");
  await sql.query(
    `INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
     VALUES ($1, $2, $3, $4, $5, $6, 'server', $7)`,
    [
      `aud-${randomUUID()}`,
      manilaNaiveTimestamp(),
      input.actor.name,
      input.actor.role,
      input.action,
      input.target,
      input.details,
    ]
  );
}
