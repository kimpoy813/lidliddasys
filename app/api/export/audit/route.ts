import { getAuditTrail } from "@/lib/repository";
import { requireSuperAdmin } from "@/lib/api-guard";
import { csvResponse, csvRow } from "@/lib/csv";

export const dynamic = "force-dynamic";

/** Audit export. The municipal office only — it records who did what. */
export async function GET() {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  const entries = await getAuditTrail();
  const rows = [
    csvRow(["Timestamp", "Actor", "Role", "Action", "Target", "IP address", "Details"]),
    ...entries.map((entry) =>
      csvRow([
        entry.timestamp,
        entry.actor,
        entry.role,
        entry.action,
        entry.target,
        entry.ipAddress,
        entry.details,
      ])
    ),
  ];

  return csvResponse(`baraaction-audit-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
