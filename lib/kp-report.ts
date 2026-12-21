import type { SessionUser } from "@/lib/session-server";
import { getBarangays } from "@/lib/repository";
import { getKpReportCases } from "@/lib/kp-repository";
import {
  buildKpComplianceReport,
  type KpComplianceReport,
  type KpComplianceRow,
} from "@/lib/kp";
import { scopeFor } from "@/lib/scope";

export interface KpReportResult {
  report: KpComplianceReport;
  rows: KpComplianceRow[];
  includeMunicipalRow: boolean;
  scopedBarangayId?: string;
}

/** One loader for screen, JSON, CSV and print; the URL cannot widen scope. */
export async function loadKpComplianceReport(
  session: SessionUser,
  year: number,
  quarter: 1 | 2 | 3 | 4,
  estimatedSavings: number | null
): Promise<KpReportResult> {
  const scope = scopeFor(session);
  const municipal = scope.kind === "municipal";
  const scopedBarangayId = municipal ? undefined : scope.barangayId;
  const [cases, barangays] = await Promise.all([
    municipal || scopedBarangayId ? getKpReportCases(scopedBarangayId) : Promise.resolve([]),
    getBarangays(),
  ]);
  const scopedBarangayName = scopedBarangayId
    ? barangays.find((barangay) => barangay.id === scopedBarangayId)?.name
    : undefined;
  const report = buildKpComplianceReport(cases, {
    year,
    quarter,
    scopedBarangayId,
    scopedBarangayName,
    estimatedSavings,
  });
  const includeMunicipalRow = municipal;
  const rows = municipal
    ? [report.municipalRow, ...report.barangayRows]
    : report.barangayRows;
  return { report, rows, includeMunicipalRow, scopedBarangayId };
}
