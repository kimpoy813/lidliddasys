import type {
  AuditEntry,
  Barangay,
  Complaint,
  NotificationItem,
  Ordinance,
  OrdinancePenalty,
  Personnel,
  User,
} from "./types";
import { barangays as referenceBarangays } from "./data";
import { ordinances as referenceOrdinances } from "./ordinances";
import { getSql, isDatabaseAvailable } from "./db";
import { ensureDatabaseReady } from "./bootstrap";
import { manilaDateOnlyOf, manilaNaiveTimestamp, parseManilaDateTime } from "./manila-date";

/**
 * Repository layer.
 *
 * Reads from PostgreSQL. There is no sample-record fallback any more: when the
 * database is unreachable, non-strict reads return empty lists rather than
 * bundled fake complaints. Critical workspace reads use strict mode and fail
 * visibly instead of presenting a failure as an empty result.
 *
 * The barangay list is the one exception. It is reference data the system owns
 * rather than something a resident filed, and the filing form cannot work
 * without it, so the bundled list is served when the database is down.
 */

function mapComplaint(row: Record<string, unknown>): Complaint {
  return {
    id: row.id as string,
    trackingNumber: row.tracking_number as string,
    previousTrackingNumber: (row.previous_tracking_number as string) ?? undefined,
    title: row.title as string,
    category: row.category as Complaint["category"],
    status: row.status as Complaint["status"],
    channel: row.channel as Complaint["channel"],
    dateFiled: formatDate(row.date_filed),
    updatedAt: formatDate(row.updated_at),
    barangayId: row.barangay_id as string,
    complainantName: row.complainant_name as string,
    complainantContact: row.complainant_contact as string,
    complainantAddress: row.complainant_address as string,
    description: row.description as string,
    incidentDate: formatDate(row.incident_date),
    incidentLocation: row.incident_location as string,
    landmark: (row.landmark as string) ?? undefined,
    personsInvolved: (row.persons_involved as string) ?? undefined,
    involvesOthers: (row.involves_others as Complaint["involvesOthers"]) ?? undefined,
    hearingAt: (row.hearing_at as string) ?? undefined,
    hearingWhere: (row.hearing_where as string) ?? undefined,
    assignedTo: (row.assigned_to as string) ?? undefined,
    assignedPersonnelId: (row.assigned_personnel_id as string) ?? undefined,
    priority: row.priority as Complaint["priority"],
    resolution: (row.resolution as string) ?? undefined,
    resolutionDate: row.resolution_date ? formatDate(row.resolution_date) : undefined,
    rejectionReason: (row.rejection_reason as string) ?? undefined,
    isAnonymous: Boolean(row.is_anonymous),
    evidence: [],
    actions: [],
    timeline: [],
  };
}

function formatDate(value: unknown): string {
  // Date-only columns: a Date object keeps its calendar day in Manila time,
  // and a date-only string is already the day — never shift either by slicing
  // a UTC ISO string.
  return manilaDateOnlyOf(value);
}

/**
 * A timestamp column, shown as the wall clock the office keeps: Manila date
 * and time, the same shape the audit trail prints.
 */
function formatTimestamp(value: unknown): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : manilaNaiveTimestamp(value);
  const parsed = parseManilaDateTime(value);
  return parsed ? manilaNaiveTimestamp(parsed) : "";
}

/**
 * Whether reads may use the database at all.
 *
 * Two distinct answers, because they mean different things to the UI:
 *   "unavailable" — no database configured, or the connection failed. Records
 *                   cannot be shown and saying "no records" would be a lie.
 *   "error" — the database is reachable but a read failed (a query error, an
 *             out-of-date schema). Also not "no records", and not something a
 *             reload fixes by itself.
 */
type ReadState = "live" | "unavailable" | "error";

async function readState(): Promise<ReadState> {
  if (!(await isDatabaseAvailable())) return "unavailable";
  return (await ensureDatabaseReady()) ? "live" : "error";
}

/**
 * Whether the last complaint read failed, so a page can say so instead of
 * rendering an empty register. Reset on every successful read.
 *
 * A module-level flag rather than a thrown error: complaints are read by server
 * components, where a throw becomes a generic error page; "could not read the
 * records" is the accurate message and the surrounding workspace still works.
 */
let complaintsReadFailed = false;
export function complaintsReadFaulty(): boolean {
  return complaintsReadFailed;
}

export async function getBarangays(): Promise<Barangay[]> {
  const state = await readState();
  if (state !== "live") return referenceBarangays;
  const sql = getSql()!;
  try {
    const rows = (await sql`SELECT * FROM barangays ORDER BY name`) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      district: r.district as string,
      captain: r.captain as string,
      contact: r.contact as string,
      address: r.address as string,
      active: Boolean(r.active),
      population: Number(r.population),
    }));
  } catch {
    return referenceBarangays;
  }
}

/**
 * Barangays available for a new record or account assignment.
 *
 * The full directory remains available to administrative pages so historical
 * records and legacy assignments can still be reviewed. Inactive rows must not
 * become a new complaint's destination or a new account's home barangay.
 */
export async function getActiveBarangays(): Promise<Barangay[]> {
  const all = await getBarangays();
  return all.filter((barangay) => barangay.active);
}

/**
 * The ordinance directory.
 *
 * Ordinances are municipal reference data, like the barangay list, so the
 * bundled set is served when the database is unreachable — a visitor asking
 * what applies in their barangay gets an answer even on a deployment whose
 * storage is down. Reads never fall back to an *edited* copy, though: once the
 * municipal office changes an entry, that entry only exists in the database.
 */
export async function getOrdinances(): Promise<Ordinance[]> {
  if ((await readState()) !== "live") return referenceOrdinances;
  const sql = getSql()!;
  try {
    const rows = (await sql`
      SELECT * FROM ordinances ORDER BY sort_order, date_enacted DESC, number
    `) as Record<string, unknown>[];
    if (!rows.length) return referenceOrdinances;
    return rows.map(mapOrdinance);
  } catch {
    return referenceOrdinances;
  }
}

function mapOrdinance(row: Record<string, unknown>): Ordinance {
  return {
    id: row.id as string,
    number: row.number as string,
    title: row.title as string,
    category: row.category as Ordinance["category"],
    enactingBody: row.enacting_body as Ordinance["enactingBody"],
    barangayId: (row.barangay_id as string) ?? null,
    dateEnacted: formatDate(row.date_enacted),
    effectivityDate: formatDate(row.effectivity_date),
    status: row.status as Ordinance["status"],
    summary: row.summary as string,
    penalties: normalisePenalties(row.penalties),
    legalBasis: row.legal_basis as string,
    enforcement: row.enforcement as string,
    updatedAt: formatDate(row.updated_at),
  };
}

/**
 * The driver returns JSONB as a parsed array on some connections and as a
 * string on others. Both are handled here so a page never renders
 * "[object Object]" where a fine should be.
 */
function normalisePenalties(value: unknown): OrdinancePenalty[] {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === "object")
    .map((p) => ({
      offense: Number(p.offense) as OrdinancePenalty["offense"],
      fineCentavos:
        p.fineCentavos === null || p.fineCentavos === undefined
          ? null
          : Number(p.fineCentavos),
      imprisonmentDays:
        p.imprisonmentDays === null || p.imprisonmentDays === undefined
          ? null
          : Number(p.imprisonmentDays),
      communityServiceHours:
        p.communityServiceHours === null || p.communityServiceHours === undefined
          ? null
          : Number(p.communityServiceHours),
      additional: (p.additional as string) || undefined,
    }))
    .sort((a, b) => a.offense - b.offense);
}

export async function getPersonnel(): Promise<Personnel[]> {
  if ((await readState()) !== "live") return [];
  const sql = getSql()!;
  try {
    const rows = (await sql`SELECT * FROM personnel ORDER BY name`) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      role: r.role as string,
      barangayId: r.barangay_id as string,
      contact: r.contact as string,
      active: Boolean(r.active),
    }));
  } catch {
    return [];
  }
}

/**
 * The signed-in account's own row. Scoping the query by id keeps a personal
 * page from loading the whole staff directory just to display one profile.
 */
export async function getUserById(id: string): Promise<User | null> {
  if ((await readState()) !== "live") return null;
  const sql = getSql()!;
  try {
    const rows = (await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`) as Record<string, unknown>[];
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id as string,
      name: r.name as string,
      email: r.email as string,
      role: r.role as User["role"],
      barangayId: (r.barangay_id as string) ?? undefined,
      contact: (r.contact as string) ?? undefined,
      address: (r.address as string) ?? undefined,
      createdAt: formatDate(r.created_at),
      active: Boolean(r.active),
    };
  } catch {
    return null;
  }
}

export async function getUsers(): Promise<User[]> {
  if ((await readState()) !== "live") return [];
  const sql = getSql()!;
  try {
    const rows = (await sql`SELECT * FROM users ORDER BY created_at`) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      email: r.email as string,
      role: r.role as User["role"],
      barangayId: (r.barangay_id as string) ?? undefined,
      contact: (r.contact as string) ?? undefined,
      address: (r.address as string) ?? undefined,
      createdAt: formatDate(r.created_at),
      active: Boolean(r.active),
      // The queue is derived from this field, so a timestamp the formatter
      // cannot read must not read as "no request". The raw value is a worse
      // display than a formatted one, but an invisible request is worse than
      // both: the office would be told nothing while the account holder waits.
      resetRequestedAt:
        formatTimestamp(r.reset_requested_at) ||
        (r.reset_requested_at ? String(r.reset_requested_at) : undefined),
      resetRequestNote: (r.reset_request_note as string) ?? undefined,
    }));
  } catch {
    return [];
  }
}

export async function getComplaints(filter: { id?: string; barangayId?: string; residentUserId?: string; strict?: boolean } = {}): Promise<Complaint[]> {
  const state = await readState();
  if (state !== "live") {
    complaintsReadFailed = true;
    if (filter.strict) throw new Error("The complaint records could not be read.");
    return [];
  }
  const sql = getSql()!;
  try {
    const rows = (await sql`
      SELECT * FROM complaints
      WHERE (${filter.id ?? null}::text IS NULL OR id = ${filter.id ?? null})
        AND (${filter.barangayId ?? null}::text IS NULL OR barangay_id = ${filter.barangayId ?? null})
        AND (${filter.residentUserId ?? null}::text IS NULL OR resident_user_id = ${filter.residentUserId ?? null})
      ORDER BY date_filed DESC, created_at DESC NULLS LAST, id`) as Record<string, unknown>[];
    const complaintList = rows.map(mapComplaint);
    const ids = complaintList.map((c) => c.id);
    if (!ids.length) { complaintsReadFailed = false; return []; }
    const [attachments, actions, timeline] = await Promise.all([
      sql`SELECT id, complaint_id, name, type, size, uploaded_at, content IS NOT NULL AS available FROM attachments WHERE complaint_id = ANY(${ids})` as Promise<Record<string, unknown>[]>,
      sql`SELECT * FROM actions_taken WHERE complaint_id = ANY(${ids}) ORDER BY date` as Promise<Record<string, unknown>[]>,
      // Recorded order is the canonical history order. Legacy rows may contain
      // naive Manila wall-clock strings while new rows contain zoned ISO
      // timestamps, so lexicographic date ordering is not a reliable tie-break.
      sql`SELECT * FROM timeline_entries WHERE complaint_id = ANY(${ids}) ORDER BY entry_order, id` as Promise<Record<string, unknown>[]>,
    ]);

    for (const c of complaintList) {
      c.evidence = attachments
        .filter((a) => a.complaint_id === c.id)
        .map((a) => ({
          id: a.id as string,
          name: a.name as string,
          type: a.type as string,
          size: a.size as string,
          uploadedAt: formatDate(a.uploaded_at),
          available: Boolean(a.available),
        }));
      c.actions = actions
        .filter((a) => a.complaint_id === c.id)
        .map((a) => ({
          id: a.id as string,
          date: formatDate(a.date),
          description: a.description as string,
          personnel: a.personnel as string,
          remarks: (a.remarks as string) ?? undefined,
        }));
      c.timeline = timeline
        .filter((t) => t.complaint_id === c.id)
        .map((t) => ({
          id: t.id as string,
          date: t.date as string,
          status: t.status as Complaint["status"],
          title: t.title as string,
          description: t.description as string,
          actor: t.actor as string,
          actorRole: t.actor_role as string,
          hearingId: (t.hearing_id as string | null) ?? undefined,
          staffOnly: Boolean(t.staff_only),
        }));
    }

    complaintsReadFailed = false;
    return complaintList;
  } catch (error) {
    // Was a silent empty list. That is what made a failed read look like an
    // empty register, and a missing row look like a deleted record.
    console.error("Reading complaints failed:", error);
    complaintsReadFailed = true;
    if (filter.strict) throw new Error("The complaint records could not be read.");
    return [];
  }
}

export async function getComplaintById(id: string): Promise<Complaint | undefined> {
  const all = await getComplaints({ id, strict: true });
  const complaint = all[0];
  if (!complaint) return undefined;

  // The structured persons list is read only for a single record. The register
  // never needs it, and joining it into a list query would multiply rows for
  // every complaint that names three people.
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        SELECT id, name, address, involvement, details
        FROM complaint_persons WHERE complaint_id = ${id}
        ORDER BY created_at ASC, id ASC`) as Array<{
        id: string;
        name: string | null;
        address: string | null;
        involvement: string;
        details: string | null;
      }>;
      complaint.persons = rows.map((row) => ({
        id: String(row.id),
        name: row.name ?? undefined,
        address: row.address ?? undefined,
        involvement: row.involvement as Complaint["persons"] extends (infer P)[] | undefined
          ? P extends { involvement: infer I }
            ? I
            : never
          : never,
        details: row.details ?? undefined,
      }));
    } catch {
      // A deployment that has not run the upgrade yet has no such table; the
      // record still renders, just without the list.
      complaint.persons = undefined;
    }
  }
  return complaint;
}

export async function getComplaintByTracking(trackingNumber: string): Promise<Complaint | undefined> {
  const all = await getComplaints();
  return all.find(
    (c) => c.trackingNumber.toLowerCase() === trackingNumber.trim().toLowerCase()
  );
}

export interface NotificationQuery {
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

const NOTIFICATION_PAGE_MAX = 50;

const mapNotification = (r: Record<string, unknown>): NotificationItem => ({
  id: r.id as string,
  title: r.title as string,
  message: r.message as string,
  date: r.date as string,
  read: Boolean(r.read),
  type: r.type as NotificationItem["type"],
  complaintId: (r.complaint_id as string) ?? undefined,
});

/**
 * One page of a person's notices, newest first.
 *
 * The feed used to be read whole, which was fine while a case produced a
 * handful of notices and wrong the moment it did not: the bell only needs the
 * newest few and the page only needs one screen. Both now ask for the slice
 * they show.
 */
export async function getNotifications(
  userId?: string,
  query: NotificationQuery = {}
): Promise<NotificationItem[]> {
  if (!userId) return [];
  if ((await readState()) !== "live") throw new Error("Notifications could not be read.");
  const sql = getSql()!;
  const limit = Math.min(Math.max(query.limit ?? NOTIFICATION_PAGE_MAX, 1), NOTIFICATION_PAGE_MAX);
  const offset = Math.max(query.offset ?? 0, 0);
  try {
    // A notice that was public when an ordinary hearing was scheduled can
    // become staff-only when that hearing is later linked to KP/IDR. Filter at
    // the query boundary so both the feed and its pagination stay resident-safe.
    const rows = (query.unreadOnly
      ? await sql`SELECT n.* FROM notifications n
          JOIN users u ON u.id = n.recipient_user_id
          WHERE n.recipient_user_id = ${userId} AND n.read = FALSE
            AND (u.role <> 'resident' OR COALESCE(n.staff_only, FALSE) = FALSE)
          ORDER BY n.date DESC LIMIT ${limit} OFFSET ${offset}`
      : await sql`SELECT n.* FROM notifications n
          JOIN users u ON u.id = n.recipient_user_id
          WHERE n.recipient_user_id = ${userId}
            AND (u.role <> 'resident' OR COALESCE(n.staff_only, FALSE) = FALSE)
          ORDER BY n.date DESC LIMIT ${limit} OFFSET ${offset}`) as Record<string, unknown>[];
    return rows.map(mapNotification);
  } catch (error) {
    console.error("Reading notifications failed:", error);
    throw new Error("Notifications could not be read.");
  }
}

/** How many notices the feed holds, and how many of them are unread. */
export async function getNotificationMeta(
  userId?: string,
  options: { unreadOnly?: boolean } = {}
): Promise<{ total: number; unread: number }> {
  if (!userId) return { total: 0, unread: 0 };
  if ((await readState()) !== "live") return { total: 0, unread: 0 };
  const sql = getSql()!;
  try {
    const rows = (await sql`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE n.read = FALSE)::int AS unread
      FROM notifications n
      JOIN users u ON u.id = n.recipient_user_id
      WHERE n.recipient_user_id = ${userId}
        AND (u.role <> 'resident' OR COALESCE(n.staff_only, FALSE) = FALSE)
    `) as Array<{ total: number; unread: number }>;
    const unread = rows[0]?.unread ?? 0;
    const total = rows[0]?.total ?? 0;
    return { total: options.unreadOnly ? unread : total, unread };
  } catch {
    return { total: 0, unread: 0 };
  }
}

/** Removes one of this person's notices. Someone else's id matches nothing. */
export async function deleteNotification(userId: string, id: string): Promise<boolean> {
  if ((await readState()) !== "live") throw new Error("Notifications could not be updated.");
  const sql = getSql()!;
  const rows = (await sql`
    DELETE FROM notifications WHERE id = ${id} AND recipient_user_id = ${userId} RETURNING id
  `) as Array<{ id: string }>;
  return rows.length > 0;
}

/**
 * How many notifications nobody has read yet.
 *
 * The bell badge used to be a hardcoded red dot, so it was on permanently and
 * meant nothing — a dot that is always lit is indistinguishable from a dot that
 * is broken. This is the number the badge needs; it returns 0 when there is no
 * database, which is the honest answer rather than "unknown, so show a dot".
 *
 * Counted in SQL rather than by fetching the table: the shell asks for this on
 * every admin page render.
 */
export async function getUnreadNotificationCount(userId?: string): Promise<number> {
  if (!userId) return 0;
  if ((await readState()) !== "live") return 0;
  const sql = getSql()!;
  try {
    const rows = (await sql`
      SELECT COUNT(*)::int AS unread
      FROM notifications n
      JOIN users u ON u.id = n.recipient_user_id
      WHERE n.read = FALSE AND n.recipient_user_id = ${userId}
        AND (u.role <> 'resident' OR COALESCE(n.staff_only, FALSE) = FALSE)
    `) as Array<{ unread: number }>;
    return rows[0]?.unread ?? 0;
  } catch {
    // A missing notifications table on a fresh deployment is not an error the
    // chrome should report; it simply has nothing unread.
    return 0;
  }
}

export async function getAuditTrail(): Promise<AuditEntry[]> {
  if ((await readState()) !== "live") return [];
  const sql = getSql()!;
  try {
    const rows = (await sql`SELECT * FROM audit_trail ORDER BY timestamp DESC`) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: r.id as string,
      timestamp: r.timestamp as string,
      actor: r.actor as string,
      role: r.role as string,
      action: r.action as string,
      target: r.target as string,
      ipAddress: r.ip_address as string,
      details: r.details as string,
    }));
  } catch {
    return [];
  }
}
/** Account ownership is kept server-side and never serialized into staff UI data. */
export async function getResidentComplaintIds(userId: string): Promise<Set<string>> {
  if (!userId) return new Set();
  if ((await readState()) !== "live") throw new Error("Complaint ownership could not be read.");
  try {
    const sql = getSql()!;
    const rows = await sql`SELECT id FROM complaints WHERE resident_user_id = ${userId}`;
    return new Set(rows.map((row) => String(row.id)));
  } catch (error) {
    console.error("Reading resident complaint ownership failed:", error);
    throw new Error("Complaint ownership could not be read.");
  }
}

/**
 * How many complaints each resident account has filed.
 *
 * One grouped query rather than one per resident: the resident records page
 * lists every account, and a query per row is the classic way to make a page
 * that is fine with five residents and unusable with five hundred.
 */
export async function getResidentComplaintCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if ((await readState()) !== "live") return counts;
  try {
    const sql = getSql()!;
    const rows = await sql`
      SELECT resident_user_id, COUNT(*)::int AS n
        FROM complaints
       WHERE resident_user_id IS NOT NULL
       GROUP BY resident_user_id`;
    for (const row of rows) {
      counts.set(String(row.resident_user_id), Number(row.n) || 0);
    }
  } catch (error) {
    // A count that cannot be read is not a reason to hide the accounts: the
    // page shows them with no figure rather than failing.
    console.error("Reading resident complaint counts failed:", error);
  }
  return counts;
}

/** A bounded, scoped register read. Search, counts, sorting, and paging happen in PostgreSQL. */
export async function getComplaintRegister(options: {
  scopeBarangayId?: string; query: string; category: string; status: string;
  channel: string; barangay: string; sort: string; page: number;
}) {
  if ((await readState()) !== "live") throw new Error("The complaint records could not be read. Check /api/health and the database connection.");
  const sql = getSql()!;
  const scope = options.scopeBarangayId ?? null;
  const query = options.query.trim().toLowerCase().slice(0, 200);
  const category = options.category === "All" ? null : options.category;
  const status = options.status === "All" ? null : options.status;
  const channel = options.channel === "All" ? null : options.channel;
  const barangay = options.barangay === "All" ? null : options.barangay;
  try {
    // A single aggregate counts all scoped rows and those matching the filters.
    const counts = await sql`
      SELECT count(*)::int AS total, count(*) FILTER (WHERE c.status = 'Assigned')::int AS legacy_assigned, count(*) FILTER (WHERE
        (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${status}::text IS NULL OR (${status} <> 'Other' AND c.status = ${status})
          OR (${status} = 'Other' AND c.status NOT IN ('Submitted', 'Under Review', 'In Progress', 'Resolved')))
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
      )::int AS matched,
      -- Per-status counts under the same filters minus the status facet itself,
      -- so the register's summary strip can offer each status as one-click filter.
      count(*) FILTER (WHERE (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
        AND c.status = 'Submitted')::int AS status_submitted,
      count(*) FILTER (WHERE (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
        AND c.status = 'Under Review')::int AS status_under_review,
      count(*) FILTER (WHERE (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
        AND c.status = 'In Progress')::int AS status_in_progress,
      count(*) FILTER (WHERE (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
        AND c.status = 'Resolved')::int AS status_resolved,
      count(*) FILTER (WHERE (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
        AND c.status NOT IN ('Submitted', 'Under Review', 'In Progress', 'Resolved'))::int AS status_other
      FROM complaints c
      WHERE (${scope}::text IS NULL OR c.barangay_id = ${scope})`;
    const categoryRows = await sql`SELECT DISTINCT category FROM complaints WHERE (${scope}::text IS NULL OR barangay_id = ${scope}) ORDER BY category`;
    const categories = categoryRows.map(row => String(row.category));
    const total = Number(counts[0].total), matched = Number(counts[0].matched);
    const page = Math.max(1, Math.min(options.page, Math.max(1, Math.ceil(matched / 8))));
    const sort = options.sort;
    const rows = await sql`
      SELECT c.* FROM complaints c LEFT JOIN barangays b ON b.id = c.barangay_id
      WHERE (${scope}::text IS NULL OR c.barangay_id = ${scope})
        AND (${query} = '' OR strpos(lower(c.title), ${query}) > 0 OR strpos(lower(c.tracking_number), ${query}) > 0
          OR strpos(lower(coalesce(c.previous_tracking_number, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.complainant_name, '')), ${query}) > 0
          OR strpos(lower(coalesce(c.persons_involved, '')), ${query}) > 0)
        AND (${category}::text IS NULL OR c.category = ${category})
        AND (${status}::text IS NULL OR (${status} <> 'Other' AND c.status = ${status})
          OR (${status} = 'Other' AND c.status NOT IN ('Submitted', 'Under Review', 'In Progress', 'Resolved')))
        AND (${channel}::text IS NULL OR c.channel = ${channel})
        AND (${barangay}::text IS NULL OR c.barangay_id = ${barangay})
      ORDER BY
        CASE WHEN ${sort} = 'dateFiled:desc' THEN c.date_filed END DESC,
        CASE WHEN ${sort} = 'dateFiled:asc' THEN c.date_filed END ASC,
        CASE WHEN ${sort} = 'dateFiled:desc' THEN c.created_at END DESC NULLS LAST,
        CASE WHEN ${sort} = 'dateFiled:asc' THEN c.created_at END ASC NULLS FIRST,
        CASE WHEN ${sort} = 'status:asc' THEN c.status WHEN ${sort} = 'trackingNumber:asc' THEN c.tracking_number
          WHEN ${sort} = 'title:asc' THEN c.title WHEN ${sort} = 'category:asc' THEN c.category
          WHEN ${sort} = 'barangay:asc' THEN b.name END ASC,
        c.id ASC LIMIT 8 OFFSET ${(page - 1) * 8}`;
    complaintsReadFailed = false;
    return {
      complaints: (rows as Record<string, unknown>[]).map(mapComplaint),
      total,
      matched,
      page,
      categories,
      statusCounts: {
        Submitted: Number(counts[0].status_submitted),
        "Under Review": Number(counts[0].status_under_review),
        "In Progress": Number(counts[0].status_in_progress),
        Resolved: Number(counts[0].status_resolved),
        Other: Number(counts[0].status_other),
      },
      hasLegacyAssigned: Number(counts[0].legacy_assigned) > 0,
    };
  } catch (error) {
    console.error("Reading complaint register failed:", error);
    complaintsReadFailed = true;
    throw new Error("The complaint records could not be read. Check /api/health and the database connection.");
  }
}
