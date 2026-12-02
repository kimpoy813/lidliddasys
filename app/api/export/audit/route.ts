import { getAuditTrail } from "@/lib/repository";
import { csvResponse, csvRow } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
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
