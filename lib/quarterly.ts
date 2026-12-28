import { buildLogbook, type LogbookEntry, type LogbookDisposition } from "./logbook";

/**
 * Quarterly complaint reports (spec part 4).
 *
 * Every figure is computed from the records the logbook already derives, so the
 * report can never be at odds with the official register. The period (year +
 * quarter) defines the report window; category and status are drill-down
 * filters for the detailed table and the export.
 */

export type QuarterSelection = 1 | 2 | 3 | 4 | "all";

export interface QuarterlyFilter {
  year: number;
  quarter: QuarterSelection;
  category: string; // "All" or a specific category
  status: LogbookDisposition | "All";
}

export interface QuarterlyReport {
  year: number;
  quarter: QuarterSelection;
  periodLabel: string;
  from: string;
  to: string;
  entries: LogbookEntry[];
  totalReceived: number;
  totalPending: number;
  totalResolved: number;
  totalReferred: number;
  totalSettled: number;
  totalUnsettled: number;
  totalOtherDispositions: number;
  byCategory: { category: string; count: number }[];
  byStatus: { status: LogbookDisposition; count: number }[];
}

function quarterRange(year: number, quarter: QuarterSelection): { from: string; to: string } {
  if (quarter === "all") return { from: "0000-01-01", to: "9999-12-31" };
  const starts = { 1: "01-01", 2: "04-01", 3: "07-01", 4: "10-01" } as const;
  const ends = { 1: "03-31", 2: "06-30", 3: "09-30", 4: "12-31" } as const;
  return { from: `${year}-${starts[quarter]}`, to: `${year}-${ends[quarter]}` };
}

export function quarterLabel(quarter: QuarterSelection): string {
  if (quarter === "all") return "Full Year";
  return ["First Quarter", "Second Quarter", "Third Quarter", "Fourth Quarter"][quarter - 1];
}

const PENDING: LogbookDisposition[] = [
  "PENDING REVIEW",
  "UNDER INITIAL ASSESSMENT",
  "HEARING COMPLETED",
  "FOR FURTHER PROCEEDINGS",
  "REFERRED TO KATARUNGANG PAMBARANGAY",
  "UNDER MEDIATION",
  "UNDER CONCILIATION",
];

function tally<T>(items: T[], key: (item: T) => string): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export async function buildQuarterlyReport(
  filter: QuarterlyFilter,
  barangayId?: string,
  barangayName?: string
): Promise<QuarterlyReport> {
  const all = await buildLogbook(barangayId, barangayName);
  const { from, to } = quarterRange(filter.year, filter.quarter);

  const inPeriod = all.filter(
    (e) => e.dateReceived >= from && e.dateReceived <= to
  );

  const byCategory = tally(inPeriod, (e) => e.category).map(({ label, count }) => ({
    category: label,
    count,
  }));
  const byStatus = tally(inPeriod, (e) => e.finalStatus).map(({ label, count }) => ({
    status: label as LogbookDisposition,
    count,
  }));

  const totalReceived = inPeriod.length;
  const totalPending = inPeriod.filter((e) => PENDING.includes(e.finalStatus)).length;
  const totalResolved = inPeriod.filter((e) => e.finalStatus === "RESOLVED").length;
  const totalReferred = inPeriod.filter((e) =>
    e.finalStatus.startsWith("REFERRED") ||
    ["UNDER MEDIATION", "UNDER CONCILIATION", "SETTLED", "NOT SETTLED", "CERTIFICATION TO FILE ACTION", "OTHER AUTHORIZED DISPOSITION"].includes(e.finalStatus)
  ).length;
  const totalSettled = inPeriod.filter(
    (e) => e.finalStatus === "SETTLED" || e.finalStatus === "RESOLVED"
  ).length;
  const totalUnsettled = inPeriod.filter((e) => e.finalStatus === "NOT SETTLED").length;
  const totalOtherDispositions = inPeriod.filter((e) =>
    ["CERTIFICATION TO FILE ACTION", "OTHER AUTHORIZED DISPOSITION"].includes(e.finalStatus)
  ).length;

  const entries = inPeriod.filter((e) => {
    if (filter.category !== "All" && e.category !== filter.category) return false;
    if (filter.status !== "All" && e.finalStatus !== filter.status) return false;
    return true;
  });

  return {
    year: filter.year,
    quarter: filter.quarter,
    periodLabel: quarterLabel(filter.quarter),
    from,
    to,
    entries,
    totalReceived,
    totalPending,
    totalResolved,
    totalReferred,
    totalSettled,
    totalUnsettled,
    totalOtherDispositions,
    byCategory,
    byStatus,
  };
}
