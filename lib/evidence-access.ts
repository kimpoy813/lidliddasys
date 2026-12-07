import { getSql } from "@/lib/db";
import type { SessionUser } from "@/lib/session-server";

/** Verify ownership or staff barangay access on the server for every file. */
export async function mayAccessEvidence(session: SessionUser, complaintId: string): Promise<boolean> {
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
