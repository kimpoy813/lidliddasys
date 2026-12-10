import { getSql } from "@/lib/db";
import type { SessionUser } from "@/lib/session-server";

/**
 * Check the account's authority to read or upload complaint evidence.
 *
 * Staff access is limited to the municipality or the staff member's assigned
 * barangay. Resident access is limited to complaints linked to that resident's
 * account. Tracking-number verification is not an access grant for either
 * role; this server-side scope check is the authority.
 */
export async function mayAccessEvidence(
  session: SessionUser,
  complaintId: string
): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;

  const rows = await sql`
    SELECT id FROM complaints WHERE id = ${complaintId} AND (
      ${session.role} = 'super_admin' OR
      (${session.role} = 'barangay_admin' AND barangay_id = ${session.barangayId ?? null}) OR
      (${session.role} = 'resident' AND resident_user_id = ${session.userId})
    ) LIMIT 1`;
  return rows.length > 0;
}
