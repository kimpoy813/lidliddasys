import { getSql } from "@/lib/db";

/**
 * Hearings (spec §7).
 *
 * A hearing is an event, not a complaint status. The complaint itself only ever
 * holds one of four stages; a hearing is something the barangay holds *during*
 * `In Progress`, and a case can hold several over its life — a first hearing
 * that both parties failed to attend, a rescheduled one, a follow-up to receive
 * an agreement, and so on.
 *
 * Nothing here computes an outcome. The system records that a hearing happened
 * and what the barangay asked for; whether an agreement was reached, and
 * whether it has force, is the barangay's judgement under the Katarungang
 * Pambarangay, not something a form can derive.
 */

export const HEARING_STATUSES = [
  "Scheduled",
  "Rescheduled",
  "Conducted",
  "Cancelled",
] as const;

export type HearingStatus = (typeof HEARING_STATUSES)[number];

export interface Hearing {
  id: string;
  complaintId: string;
  barangayId: string;
  status: HearingStatus;
  /** ISO timestamp, always stored with a zone. */
  hearingAt: string;
  durationMinutes: number;
  venue: string;
  purpose: string;
  attendees?: string;
  remarks?: string;
  outcome?: string;
  attendanceNote?: string;
  rescheduledFromId?: string;
  cancellationReason?: string;
  /** Optional KP/IDR linkage; ordinary complaint hearings leave these null. */
  kpCaseId?: string;
  kpStage?: "Mediation" | "Conciliation" | "Arbitration";
  idrCaseId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface HearingRow {
  id: string;
  complaint_id: string;
  barangay_id: string;
  status: string;
  hearing_at: string | Date;
  duration_minutes: number;
  venue: string;
  purpose: string;
  attendees: string | null;
  remarks: string | null;
  outcome: string | null;
  attendance_note: string | null;
  rescheduled_from_id: string | null;
  cancellation_reason: string | null;
  kp_case_id: string | null;
  kp_stage: string | null;
  idr_case_id: string | null;
  created_by: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : value;
}

export function mapHearing(row: HearingRow): Hearing {
  return {
    id: String(row.id),
    complaintId: String(row.complaint_id),
    barangayId: String(row.barangay_id),
    status: (HEARING_STATUSES as readonly string[]).includes(row.status)
      ? (row.status as HearingStatus)
      : "Scheduled",
    hearingAt: iso(row.hearing_at),
    durationMinutes: Number(row.duration_minutes) || 60,
    venue: row.venue,
    purpose: row.purpose,
    attendees: row.attendees ?? undefined,
    remarks: row.remarks ?? undefined,
    outcome: row.outcome ?? undefined,
    attendanceNote: row.attendance_note ?? undefined,
    rescheduledFromId: row.rescheduled_from_id ?? undefined,
    cancellationReason: row.cancellation_reason ?? undefined,
    kpCaseId: row.kp_case_id ?? undefined,
    kpStage: (row.kp_stage as Hearing["kpStage"]) ?? undefined,
    idrCaseId: row.idr_case_id ?? undefined,
    createdBy: row.created_by,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

const SELECT = `SELECT id, complaint_id, barangay_id, status, hearing_at, duration_minutes,
       venue, purpose, attendees, remarks, outcome, attendance_note,
       rescheduled_from_id, cancellation_reason, kp_case_id, kp_stage, idr_case_id,
       created_by, created_at, updated_at
  FROM hearings`;

/** Every hearing on one complaint, newest first — the case page's list. */
export async function getHearingsForComplaint(complaintId: string): Promise<Hearing[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql.query(
      `${SELECT} WHERE complaint_id = $1 ORDER BY hearing_at DESC`,
      [complaintId]
    )) as HearingRow[];
    return rows.map(mapHearing);
  } catch {
    return [];
  }
}

/** The calendar for one barangay, or the whole municipality. */
export async function getHearingsInRange(
  from: string,
  to: string,
  barangayId?: string
): Promise<Hearing[]> {
  const sql = getSql();
  if (!sql) return [];
  const params: unknown[] = [from, to];
  let where = `WHERE hearing_at >= $1 AND hearing_at < $2`;
  if (barangayId) {
    params.push(barangayId);
    where += ` AND barangay_id = $3`;
  }
  try {
    const rows = (await sql.query(
      `${SELECT} ${where} ORDER BY hearing_at ASC`,
      params
    )) as HearingRow[];
    return rows.map(mapHearing);
  } catch {
    return [];
  }
}

export async function getHearingById(id: string): Promise<Hearing | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  const rows = (await sql.query(`${SELECT} WHERE id = $1`, [id])) as HearingRow[];
  return rows[0] ? mapHearing(rows[0]) : undefined;
}

export interface HearingConflict {
  id: string;
  purpose: string;
  hearingAt: string;
  durationMinutes: number;
  venue: string;
}

/**
 * Overlapping hearings in the same barangay (spec §7: prevent conflicts).
 *
 * Two hearings collide when their time ranges overlap *and* they are in the
 * same barangay. The venue is not part of the test: a barangay hall with one
 * room cannot hold two hearings at noon just because one was booked as "Covered
 * Court". A cancelled hearing never conflicts — the slot was given back.
 *
 * `ignoreId` lets an edit skip itself.
 */
export async function findHearingConflict(input: {
  barangayId: string;
  start: Date;
  durationMinutes: number;
  ignoreId?: string;
}): Promise<HearingConflict | undefined> {
  const sql = getSql();
  if (!sql) return undefined;
  const end = new Date(input.start.getTime() + input.durationMinutes * 60_000);
  // Overlap test on ranges: existing.start < new.end AND existing.end > new.start,
  // with the existing duration computed in SQL so it stays one round trip.
  const rows = (await sql.query(
    `SELECT id, purpose, hearing_at, duration_minutes, venue
       FROM hearings
      WHERE barangay_id = $1
        AND status <> 'Cancelled'
        AND ($4::text IS NULL OR id <> $4)
        AND hearing_at < $3::timestamptz
        AND hearing_at + (duration_minutes * INTERVAL '1 minute') > $2::timestamptz
      ORDER BY hearing_at ASC
      LIMIT 1`,
    [input.barangayId, input.start.toISOString(), end.toISOString(), input.ignoreId ?? null]
  )) as Array<{
    id: string;
    purpose: string;
    hearing_at: string | Date;
    duration_minutes: number;
    venue: string;
  }>;
  const row = rows[0];
  if (!row) return undefined;
  return {
    id: String(row.id),
    purpose: row.purpose,
    hearingAt: iso(row.hearing_at),
    durationMinutes: Number(row.duration_minutes) || 60,
    venue: row.venue,
  };
}

export function newHearingId(): string {
  return `hrg-${crypto.randomUUID()}`;
}
