import { randomBytes, randomUUID } from "node:crypto";
import { getSql } from "./db";
import type { SessionUser } from "./session-server";
import { manilaNaiveTimestamp } from "./manila-date";

/**
 * Optional tracking-number verification retained for legacy clients and audit.
 *
 * Complaint access does not depend on a grant. Residents are authorized by a
 * server-side account-ownership check; staff are authorized by their role and
 * barangay scope. Public tracking returns a separately limited summary. No
 * detail page or mutation should treat one of these optional grants as an
 * additional access check.
 *
 * The verification endpoint still records short-lived, complaint-specific,
 * session-bound grants and failed attempts for compatibility. Possession of a
 * tracking number never replaces resident ownership or staff-scope checks.
 */

/** How long a grant survives without being used. */
export const GRANT_MINUTES = 15;

/** Failed verification attempts tolerated per session before a cooldown. */
export const MAX_FAILED_ATTEMPTS = 5;

/** Cooldown applied once the attempt budget is spent. */
export const LOCKOUT_MINUTES = 10;

export type AccessPurpose = "view" | "manage";

export interface ComplaintAccess {
  complaintId: string;
  grantedAt: Date;
  expiresAt: Date;
}

/**
 * Why a verification failed. The API turns every one of these into the same
 * generic message — the reason is for the audit log and for the operator, never
 * for the caller, because a specific error would confirm that a complaint
 * exists.
 */
export type VerifyOutcome =
  | { ok: true; complaintId: string; trackingNumber: string }
  | { ok: false; reason: "not_found" | "wrong_scope" | "locked_out" | "invalid" };

/**
 * Optionally confirms a tracking number against the role's scope and, on
 * success, records a legacy verification grant. The grant is not an
 * authorization check for any complaint detail, export, or mutation route.
 *
 * Ownership and barangay checks remain SQL predicates so this optional endpoint
 * cannot turn possession of a number into access to an out-of-scope complaint.
 */
export async function verifyAndGrant(
  session: SessionUser,
  sessionTokenHash: string,
  rawTrackingNumber: string,
  purpose: AccessPurpose = "view"
): Promise<VerifyOutcome> {
  const sql = getSql();
  if (!sql) return { ok: false, reason: "invalid" };

  const trackingNumber = rawTrackingNumber.trim().toUpperCase();

  // Rate limit before doing any lookup, so a script cannot use response timing
  // to distinguish "wrong number" from "no such number".
  const lock = await isLockedOut(session.userId);
  if (lock) return { ok: false, reason: "locked_out" };

  const rows = (await sql`
    SELECT c.id, c.tracking_number
    FROM complaints c
    WHERE c.tracking_number = ${trackingNumber}
      AND (
        -- The municipal office may open any complaint, but still has to
        -- present its number: monitoring is not the same thing as browsing.
        ${session.role} = 'super_admin'
        -- A barangay administrator is confined to their own barangay. The
        -- predicate is in SQL so no route can forget it.
        OR (${session.role} = 'barangay_admin' AND c.barangay_id = ${session.barangayId ?? null})
        -- A resident may only open a complaint filed under their own account.
        OR (${session.role} = 'resident' AND c.resident_user_id = ${session.userId})
      )
    LIMIT 1`) as Array<{ id: string; tracking_number: string }>;

  if (!rows.length) {
    await recordFailure(session, trackingNumber);
    // Distinguish "this number is not yours" from "this number is not anyone's"
    // only in the audit trail: the caller gets one generic answer.
    const exists = (await sql`
      SELECT 1 FROM complaints WHERE tracking_number = ${trackingNumber} LIMIT 1`) as unknown[];
    return { ok: false, reason: exists.length ? "wrong_scope" : "not_found" };
  }

  await recordSuccess(session);
  const complaintId = String(rows[0].id);
  await sql`
    INSERT INTO complaint_access_grants (
      id, session_hash, user_id, complaint_id, purpose, granted_at, expires_at
    ) VALUES (
      ${`gnt-${randomUUID()}`}, ${sessionTokenHash}, ${session.userId}, ${complaintId},
      ${purpose}, NOW(), NOW() + ${`${GRANT_MINUTES} minutes`}::interval
    )
    ON CONFLICT (session_hash, complaint_id) DO UPDATE
      SET expires_at = NOW() + ${`${GRANT_MINUTES} minutes`}::interval,
          purpose = ${purpose}`;

  await sql`
    INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
    VALUES (
      ${`aud-${randomUUID()}`}, ${manilaNaiveTimestamp()},
      ${session.name}, ${session.role}, 'Complaint access verified',
      ${trackingNumber}, 'server', ${`Tracking number verified for ${purpose} access`}
    )`;

  return { ok: true, complaintId, trackingNumber: String(rows[0].tracking_number) };
}

/**
 * Whether this session currently holds a live legacy verification grant.
 *
 * Retained for backward compatibility; complaint pages and APIs use account
 * ownership or staff role scope directly and do not consult this value.
 */
export async function hasGrant(sessionTokenHash: string, complaintId: string): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  // Reading a complaint counts as using the grant, so the window slides for an
  // active reader and closes for an idle one.
  const rows = (await sql`
    UPDATE complaint_access_grants
    SET expires_at = GREATEST(expires_at, NOW() + ${`${GRANT_MINUTES} minutes`}::interval)
    WHERE session_hash = ${sessionTokenHash}
      AND complaint_id = ${complaintId}
      AND expires_at > NOW()
    RETURNING complaint_id`) as unknown[];
  return rows.length > 0;
}

/** Explicitly ends a grant — used when a viewer closes the record. */
export async function revokeGrant(sessionTokenHash: string, complaintId: string): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  await sql`
    DELETE FROM complaint_access_grants
    WHERE session_hash = ${sessionTokenHash} AND complaint_id = ${complaintId}`;
}

/* ------------------------------------------------------------------ */
/* Failed-attempt monitoring                                           */
/* ------------------------------------------------------------------ */

async function recordFailure(session: SessionUser, attempted: string): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  await sql`
    INSERT INTO complaint_verification_attempts (id, user_id, attempted, created_at, succeeded)
    VALUES (${`att-${randomUUID()}`}, ${session.userId}, ${attempted.slice(0, 40)}, NOW(), FALSE)`;
}

async function recordSuccess(session: SessionUser): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  await sql`
    INSERT INTO complaint_verification_attempts (id, user_id, attempted, created_at, succeeded)
    VALUES (${`att-${randomUUID()}`}, ${session.userId}, '', NOW(), TRUE)`;
}

/**
 * True when this user has spent their attempt budget and is inside the cooldown.
 *
 * Counting is by user rather than by IP: a shared barangay terminal has one IP
 * for every clerk, so an IP rule would lock out the whole office because one
 * person mistyped a number five times.
 */
export async function isLockedOut(userId: string): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  const rows = (await sql`
    SELECT COUNT(*)::int AS failures, MAX(created_at) AS last_failure
    FROM complaint_verification_attempts
    WHERE user_id = ${userId} AND succeeded = FALSE
      AND created_at > NOW() - ${`${LOCKOUT_MINUTES} minutes`}::interval`) as Array<{
    failures: number;
    last_failure: string | null;
  }>;
  const failures = Number(rows[0]?.failures ?? 0);
  return failures >= MAX_FAILED_ATTEMPTS;
}

/** Seconds until the cooldown lifts, for the "try again in…" message. */
export async function lockoutRemainingSeconds(userId: string): Promise<number> {
  const sql = getSql();
  if (!sql) return 0;
  const rows = (await sql`
    SELECT GREATEST(
      0,
      EXTRACT(EPOCH FROM (
        (SELECT MAX(created_at) FROM complaint_verification_attempts
         WHERE user_id = ${userId} AND succeeded = FALSE) + ${`${LOCKOUT_MINUTES} minutes`}::interval
        - NOW()
      ))
    )::int AS seconds`) as Array<{ seconds: number }>;
  return Math.max(0, Number(rows[0]?.seconds ?? 0));
}

/** Housekeeping: drop grants and attempt rows that can no longer matter. */
export async function pruneAccessState(): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  await sql`DELETE FROM complaint_access_grants WHERE expires_at < NOW() - INTERVAL '1 hour'`;
  await sql`DELETE FROM complaint_verification_attempts WHERE created_at < NOW() - INTERVAL '1 day'`;
}

/** A token for tests and the audit log; never stored in plaintext. */
export function newGrantId(): string {
  return `gnt-${randomBytes(8).toString("hex")}`;
}
