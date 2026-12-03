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

export const statusOrder: Complaint["status"][] = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];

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
      barangay: b.name,
      total: rows.length,
      pending: rows.filter((c) =>
        ["Submitted", "Under Review", "Reopened"].includes(c.status)
      ).length,
      inProgress: rows.filter((c) =>
        ["Assigned", "In Progress"].includes(c.status)
      ).length,
      resolved: rows.filter((c) => c.status === "Resolved").length,
      closed: rows.filter((c) => c.status === "Closed").length,
      latest: rows.map((r) => r.updatedAt).sort().reverse()[0] ?? "Not set",
    };
  });
}

/**
 * Monthly filing volume derived from the records themselves, so new
 * submissions appear in the chart without any manual maintenance.
 */
export function monthlyFrequency(list: Complaint[], months = 6) {
  const now = new Date();
  const buckets: { key: string; month: string; online: number; walkIn: number }[] =
    [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      month: d.toLocaleString("en-PH", { month: "short", year: "numeric" }),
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

/** The signed-in resident's records (single demo resident in this build). */
/**
 * Complaints belonging to the signed-in resident.
 *
 * `name` comes from the session cookie (falls back to the demo persona), so a
 * resident who registers and files sees their own record rather than a
 * hardcoded sample. Seeded samples stay visible on the demo account.
 */
export function residentComplaints(list: Complaint[], name: string) {
  const normalise = (v: string) => v.trim().toLowerCase();
  const who = normalise(name);
  return list
    .filter(
      (c) =>
        normalise(c.complainantName) === who ||
        (who === normalise("Juan Dela Cruz") && c.id === "cmp-001")
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
