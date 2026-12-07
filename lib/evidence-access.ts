import { getSql } from "@/lib/db";
import type { SessionUser } from "@/lib/session-server";

/**
 * Verify ownership or staff barangay access on the server for every file —
 * *and* that the session has verified this complaint's tracking number.
 *
 * Supporting evidence is the most sensitive thing in the system (spec §5): a
 * photograph attached to a complaint about a neighbour. Role and barangay
 * checks alone are not enough, because a clerk browsing the register could
 * otherwise open evidence for a complaint they never verified.
 *
 * Two independent conditions, both required:
 *
 * 1. the session has a live access grant for this complaint (the tracking
 *    number was verified on this session), and
 * 2. the session's role and barangay actually cover this record.
 *
 * The order matters: the grant is checked first so a missing grant always reads
 * as "verify first", and so no row for the complaint is even read before it.
 * A caller without a grant learns nothing about whether the complaint exists.
 */
export async function mayAccessEvidence(
  session: SessionUser,
  complaintId: string,
  sessionHash?: string | null
): Promise<boolean> {
  // No grant, no access. A call site that forgets to pass the session hash fails
  // closed rather than silently skipping the verification step.
  if (!sessionHash) return false;

  const sql = getSql();
  if (!sql) return false;

  const { hasGrant } = await import("./complaint-access");
  if (!(await hasGrant(sessionHash, complaintId))) return false;

  const rows = await sql`
    SELECT id FROM complaints WHERE id = ${complaintId} AND (
      ${session.role} = 'super_admin' OR
      (${session.role} = 'barangay_admin' AND barangay_id = ${session.barangayId ?? null}) OR
      (${session.role} = 'resident' AND resident_user_id = ${session.userId})
    ) LIMIT 1`;
  return rows.length > 0;
}
