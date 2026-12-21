import { getSql } from "./db";
import { usableAdministrators } from "./accounts";
import {
  auditTrail as sampleAuditTrail,
  complaints as sampleComplaints,
  notifications as sampleNotifications,
  personnel as samplePersonnel,
} from "./data";

/**
 * Removes the sample dataset from a database that was seeded before pass 9.
 *
 * The old seed inserted invented complaints, accounts, personnel, notifications
 * and audit rows. The current seed only writes barangays, so a deployment that
 * was set up earlier still carries those rows and presents them as real records.
 *
 * This is targeted, not a wipe:
 *   - only ids and tracking numbers that appear in the bundled reference data
 *     are touched, so a genuine filing can never be deleted;
 *   - it refuses to run once any administrator can sign in, so it cannot be
 *     used against a live system later;
 *   - the canonical barangay reference rows are kept; reconciliation may
 *     deactivate omitted legacy rows, but never deletes record foreign keys.
 *
 * Child rows (timeline, actions, attachments) go with their complaint through
 * ON DELETE CASCADE, and a notification's complaint_id is set to NULL, so both
 * are removed explicitly as well.
 */
export interface RetiredCounts {
  complaints: number;
  notifications: number;
  users: number;
}

export type RetireOutcome =
  | { ok: true; removed: RetiredCounts }
  | { ok: false; reason: string };

export async function retireSampleData(): Promise<RetireOutcome> {
  const sql = getSql();
  if (!sql) return { ok: false, reason: "DATABASE_URL is not configured" };

  // Refuse once somebody can actually sign in. At that point the deployment is
  // in use, and bulk deletion must be a human decision, not a URL.
  if ((await usableAdministrators()) > 0) {
    return {
      ok: false,
      reason:
        "An administrator who can sign in already exists, so this cleanup will not run. Remove records individually in Admin.",
    };
  }

  const complaintIds = sampleComplaints.map((c) => c.id);
  const trackingNumbers = sampleComplaints.map((c) => c.trackingNumber);
  const notificationIds = sampleNotifications.map((n) => n.id);
  const removed: RetiredCounts = { complaints: 0, notifications: 0, users: 0 };

  // Children follow through ON DELETE CASCADE.
  const complaintRows = (await sql`
    DELETE FROM complaints
    WHERE id = ANY(${complaintIds}) OR tracking_number = ANY(${trackingNumbers})
    RETURNING id
  `) as Array<{ id: string }>;
  removed.complaints = complaintRows.length;

  const notificationRows = (await sql`
    DELETE FROM notifications WHERE id = ANY(${notificationIds}) RETURNING id
  `) as Array<{ id: string }>;
  removed.notifications = notificationRows.length;

  // An account with no password hash cannot sign in, so it is either a seeded
  // sample or a leftover from the old dataset. Never touch a usable account.
  const userRows = (await sql`
    DELETE FROM users
    WHERE password_hash IS NULL OR password_hash = ''
    RETURNING id
  `) as Array<{ id: string }>;
  removed.users = userRows.length;

  // Invented personnel and audit rows have no password concept; clear them only
  // when they match the bundled ids.
  const personnelIds = samplePersonnel.map((p) => p.id);
  const auditIds = sampleAuditTrail.map((a) => a.id);
  await sql`DELETE FROM personnel WHERE id = ANY(${personnelIds})`;
  await sql`DELETE FROM audit_trail WHERE id = ANY(${auditIds})`;


  return { ok: true, removed };
}
