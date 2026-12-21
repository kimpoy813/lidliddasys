import { NextResponse } from "next/server";
import { getAuditTrail } from "@/lib/repository";
import { requireSuperAdmin } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { csvResponse, csvRow } from "@/lib/csv";
import { manilaToday } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

/** Audit export. The municipal office only — it records who did what. */
export async function GET() {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  if (!(await isAllowed(guarded.session.role, "export_reports"))) {
    return NextResponse.json(
      { ok: false, error: "Downloading reports is switched off for your role in Admin → Permissions." },
      { status: 403 }
    );
  }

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

  return csvResponse(`baraaction-audit-${manilaToday()}.csv`, rows);
}
