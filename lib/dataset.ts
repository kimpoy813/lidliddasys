import { manilaToday, shiftMonthKey } from "./manila-date";
import { COMPLAINT_STATUSES } from "./types";
import { residentSafeTimeline } from "./kp-privacy";
import type {
  AuditEntry,
  Barangay,
  Complaint,
  NotificationItem,
  Personnel,
  User,
} from "./types";
import {
  getBarangays,
  getComplaints,
  getPersonnel,
  getUsers,
  getNotifications,
  getAuditTrail,
} from "./repository";

/**
 * The single source of truth for pages.
 *
 * Pages previously imported the bundled reference arrays directly, which meant
 * a complaint written to the database never appeared anywhere. Everything now
 * reads through the repository, which serves live records when the database is
 * reachable and falls back to the reference dataset otherwise.
 *
 * Server components call these directly. Client components receive the result
 * as props from a server wrapper.
 */

export interface WorkspaceData {
  complaints: Complaint[];
  barangays: Barangay[];
  personnel: Personnel[];
  users: User[];
  notifications: NotificationItem[];
  auditTrail: AuditEntry[];
}

export async function loadWorkspace(): Promise<WorkspaceData> {
  const [complaints, barangays, personnel, users, notifications, auditTrail] =
    await Promise.all([
      getComplaints(),
      getBarangays(),
      getPersonnel(),
      getUsers(),
      getNotifications(),
      getAuditTrail(),
    ]);
  return { complaints, barangays, personnel, users, notifications, auditTrail };
}

/* ------------------------------------------------------------------ */
/* Derived analytics                                                   */
/* ------------------------------------------------------------------ */

export const statusOrder: Complaint["status"][] = [...COMPLAINT_STATUSES];

export function countByStatus(list: Complaint[]) {
  return statusOrder.map((status) => ({
    status,
    count: list.filter((c) => c.status === status).length,
  }));
}

export function countByCategory(list: Complaint[]) {
  const map = new Map<string, number>();
  list.forEach((c) => map.set(c.category, (map.get(c.category) ?? 0) + 1));
  return Array.from(map.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

export function countByBarangay(list: Complaint[], barangays: Barangay[]) {
  return barangays.map((b) => {
    const rows = list.filter((c) => c.barangayId === b.id);
    return {
      // The id travels with the row so a table action can link to that
      // barangay's records. Without it the "View details" links could only go to
      // the unfiltered register, which is what they used to do.
      barangayId: b.id,
      barangay: b.name,
      total: rows.length,
      pending: rows.filter((c) =>
        ["Submitted", "Under Review", "Reopened"].includes(c.status)
      ).length,
      inProgress: rows.filter((c) =>
        c.status === "In Progress"
      ).length,
      resolved: rows.filter((c) => c.status === "Resolved").length,
      closed: 0,
      latest: rows.map((r) => r.updatedAt).sort().reverse()[0] ?? "Not set",
    };
  });
}

/**
 * Monthly filing volume derived from the records themselves, so new
 * submissions appear in the chart without any manual maintenance.
 */
export function monthlyFrequency(list: Complaint[], months = 6) {
  // Buckets follow the Manila calendar, like every other "this month" in the
  // system: on a UTC server at 00:30 Manila time, the local getters named
  // last month and the current month's filings fell off the chart.
  const currentKey = manilaToday().slice(0, 7);
  const buckets: { key: string; month: string; online: number; walkIn: number }[] =
    [];
  for (let i = months - 1; i >= 0; i--) {
    const key = shiftMonthKey(currentKey, -i);
    const [year, monthIndex] = key.split("-").map(Number);
    buckets.push({
      key,
      month: new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila", month: "short", year: "numeric",
      }).format(new Date(Date.UTC(year, monthIndex - 1, 1))),
      online: 0,
      walkIn: 0,
    });
  }
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  for (const c of list) {
    const key = (c.dateFiled ?? "").slice(0, 7);
    const bucket = byKey.get(key);
    if (!bucket) continue;
    if (c.channel === "Walk-in") bucket.walkIn += 1;
    else bucket.online += 1;
  }
  return buckets.map(({ month, online, walkIn }) => ({ month, online, walkIn }));
}

/** Barangay name lookup that works for both live and fallback records. */
export function barangayLabel(barangays: Barangay[], id: string): string {
  return barangays.find((b) => b.id === id)?.name ?? "Unassigned";
}

/**
 * Complaints belonging to the signed-in resident.
 *
 * Matched strictly by the name on the session cookie. There is no special case
 * for any account and no fallback population: a blank name matches nothing, so
 * a lost session shows an empty dashboard rather than someone else's records.
 */
export function residentComplaints(list: Complaint[], ownedIds: ReadonlySet<string>) {
  return list
    .filter((c) => ownedIds.has(c.id))
    // The register's "latest update" is resident-facing too. Filter the
    // timeline here, not only on the detail page, so a staff-only KP/IDR event
    // cannot become the latest visible title on the dashboard.
    .map((c) => ({ ...c, timeline: residentSafeTimeline(c.timeline) }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
