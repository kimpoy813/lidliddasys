import { randomBytes, randomUUID } from "node:crypto";
import { getSql } from "./db";
import type { SessionUser } from "./session-server";

/**
 * Complaint access verification.
 *
 * The thesis requirement is blunt: **no individual complaint may be viewed
 * without its tracking number**, and that applies to all three roles. A
 * barangay administrator browsing the register, a super administrator
 * monitoring a barangay, and a resident opening their own complaint all have to
 * present the number first.
 *
 * Authentication alone is therefore not enough. This module issues a *grant*:
 * a short-lived, complaint-specific, session-bound record created only after
 * the tracking number, the role, the ownership rule, and the barangay rule have
 * all been satisfied. Everything that renders or mutates one complaint checks
 * for a grant rather than inferring permission from the session.
 *
 * Design notes:
 *
 * - **Possession of the number is one factor, not the whole test.** A resident
 *   who types somebody else's number still fails the ownership check; a
 *   barangay administrator who types another barangay's number still fails the
 *   barangay check. Possession alone is explicitly insufficient, per spec §5.
 * - **Grants are stored server-side**, keyed to the session's token digest, so
 *   a copied cookie cannot be paired with somebody else's grant.
 * - **Grants expire.** Fifteen minutes of inactivity, refreshed on use, so a
 *   clerk who walks away from an unlocked terminal does not leave a complaint
 *   open to the next person at the desk.
 * - **Grants are per complaint**, never per query. A directory can list
 *   reference rows; it cannot carry grants for everything it listed.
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
 * Checks the tracking number against the role's own access rules and, on
 * success, issues a grant.
 *
 * The ownership and barangay checks are SQL predicates rather than application
 * `if`s, so a mistake in one route cannot skip them: there is no path from a
 * tracking number to a complaint row that does not pass through this query.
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
      ${`aud-${randomUUID()}`}, ${new Date().toISOString().slice(0, 16).replace("T", " ")},
      ${session.name}, ${session.role}, 'Complaint access verified',
      ${trackingNumber}, 'server', ${`Tracking number verified for ${purpose} access`}
    )`;

  return { ok: true, complaintId, trackingNumber: String(rows[0].tracking_number) };
}

/**
 * Whether this session currently holds a live grant for this complaint.
 *
 * Called by every page and route that renders confidential detail. Returns
 * false for an expired grant, which is what makes the fifteen-minute window
 * meaningful rather than decorative.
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
