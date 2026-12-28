import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { Button } from "@/components/ui/button";
import { Select, Label } from "@/components/ui/field";
import { LogbookStatusBadge } from "@/components/admin/logbook-status-badge";
import { QuarterlyExportButtons } from "@/components/admin/quarterly-export-buttons";
import { buildQuarterlyReport, quarterLabel, type QuarterSelection } from "@/lib/quarterly";
import type { LogbookDisposition } from "@/lib/logbook";
import { getBarangays } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeBarangayName } from "@/lib/scope";
import { manilaToday } from "@/lib/manila-date";
import { LocalizedText } from "@/components/i18n/language-provider";

export const metadata: Metadata = { title: "Quarterly Reports | BaraAction" };
export const dynamic = "force-dynamic";

const ALL = "All";
const STATUS_OPTIONS: LogbookDisposition[] = [
  "PENDING REVIEW",
  "UNDER INITIAL ASSESSMENT",
  "HEARING COMPLETED",
  "FOR FURTHER PROCEEDINGS",
  "REFERRED TO KATARUNGANG PAMBARANGAY",
  "UNDER MEDIATION",
  "UNDER CONCILIATION",
  "SETTLED",
  "NOT SETTLED",
  "CERTIFICATION TO FILE ACTION",
  "OTHER AUTHORIZED DISPOSITION",
  "RESOLVED",
  "CLOSED",
];

export default async function QuarterlyReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; quarter?: string; category?: string; status?: string }>;
}) {
  const session = await getSession();
  const scope = scopeFor(session);
  const barangays = await getBarangays();
  const barangayName = scopeBarangayName(scope, barangays);
  const isMunicipal = scope.kind === "municipal";

  const params = await searchParams;
  const currentYear = Number(manilaToday().slice(0, 4));
  const year = Number(params.year) || currentYear;
  const quarterRaw = params.quarter ?? "all";
  const quarter: QuarterSelection = quarterRaw === "all" ? "all" : ((Number(quarterRaw) as QuarterSelection) || "all");
  const category = params.category || ALL;
  const status = (params.status as LogbookDisposition | typeof ALL) || ALL;

  const report = await buildQuarterlyReport(
    { year, quarter, category, status },
    scope.kind === "barangay" ? scope.barangayId : undefined,
    barangayName ?? undefined
  );

  const categoryOptions = report.byCategory.map((c) => c.category);
  if (category !== ALL && !categoryOptions.includes(category)) categoryOptions.unshift(category);

  const years = Array.from({ length: 6 }, (_, i) => currentYear - i);
  const quarters: { value: string; label: string }[] = [
    { value: "all", label: "Full Year" },
    { value: "1", label: "First Quarter" },
    { value: "2", label: "Second Quarter" },
    { value: "3", label: "Third Quarter" },
    { value: "4", label: "Fourth Quarter" },
  ];

  const printHref = `/print/quarterly-report?year=${year}&quarter=${quarter}${
    category !== ALL ? `&category=${encodeURIComponent(category)}` : ""
  }${status !== ALL ? `&status=${encodeURIComponent(status)}` : ""}${
    barangayName ? `&barangay=${encodeURIComponent(barangayName)}` : ""
  }`;

  const toneClass: Record<string, string> = {
    accent: "text-accent-700",
    warning: "text-warning-700",
    success: "text-success-700",
    tint: "text-tint-700",
    danger: "text-danger-700",
    gray: "text-gray-700",
  };
  const stats = [
    { label: "Total Complaints Received", value: report.totalReceived, tone: "accent" as const },
    { label: "Pending", value: report.totalPending, tone: "warning" as const },
    { label: "Resolved", value: report.totalResolved, tone: "success" as const },
    { label: "Referred to KP", value: report.totalReferred, tone: "tint" as const },
    { label: "Settled", value: report.totalSettled, tone: "success" as const },
    { label: "Not Settled", value: report.totalUnsettled, tone: "danger" as const },
    { label: "Other Dispositions", value: report.totalOtherDispositions, tone: "gray" as const },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="reports" size={28} />}
        eyebrow="Complaint Analytics"
        title="Quarterly Reports"
        description={
          isMunicipal ? (
            <LocalizedText>Consolidated quarterly complaint statistics across all participating barangays.</LocalizedText>
          ) : (
            <LocalizedText message={"Quarterly complaint statistics for Barangay {barangay}."} values={{ barangay: barangayName ?? "—" }} />
          )
        }
      />

      <form method="get" className="rounded-lg border border-border-tint bg-tint-50 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="w-full lg:w-36">
            <Label htmlFor="q-year"><LocalizedText>Year</LocalizedText></Label>
            <Select id="q-year" name="year" defaultValue={String(year)}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </div>
          <div className="w-full lg:w-44">
            <Label htmlFor="q-quarter"><LocalizedText>Quarter</LocalizedText></Label>
            <Select id="q-quarter" name="quarter" defaultValue={String(quarter)}>
              {quarters.map((q) => (
                <option key={q.value} value={q.value}>{q.label}</option>
              ))}
            </Select>
          </div>
          <div className="flex-1">
            <Label htmlFor="q-category"><LocalizedText>Category</LocalizedText></Label>
            <Select id="q-category" name="category" defaultValue={category}>
              <option value={ALL} data-localize-option="true">All</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="flex-1">
            <Label htmlFor="q-status"><LocalizedText>Status</LocalizedText></Label>
            <Select id="q-status" name="status" defaultValue={status}>
              <option value={ALL} data-localize-option="true">All</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <Button type="submit" size="sm"><LocalizedText>Generate Report</LocalizedText></Button>
        </div>
        <p className="mt-2 text-[12px] text-text-muted">
          <LocalizedText message={"Reporting period: {period} ({from} to {to})"} values={{ period: report.periodLabel, from: report.from, to: report.to }} />
        </p>
      </form>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-surface p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">{s.label}</p>
            <p className={`mt-1 text-[22px] font-semibold leading-none ${toneClass[s.tone]}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[14px] font-semibold"><LocalizedText>Complaints by Category</LocalizedText></h2>
          </div>
          <div className="divide-y divide-border-tint">
            {report.byCategory.length === 0 ? (
              <p className="px-4 py-4 text-[13px] text-text-muted"><LocalizedText>No complaints in this period.</LocalizedText></p>
            ) : (
              report.byCategory.map((c) => (
                <div key={c.category} className="flex items-center justify-between px-4 py-2 text-[13px]">
                  <span className="text-text-primary">{c.category}</span>
                  <span className="font-semibold text-text-secondary">{c.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[14px] font-semibold"><LocalizedText>Complaints by Status</LocalizedText></h2>
          </div>
          <div className="divide-y divide-border-tint">
            {report.byStatus.length === 0 ? (
              <p className="px-4 py-4 text-[13px] text-text-muted"><LocalizedText>No complaints in this period.</LocalizedText></p>
            ) : (
              report.byStatus.map((s) => (
                <div key={s.status} className="flex items-center justify-between gap-3 px-4 py-2">
                  <LogbookStatusBadge status={s.status} />
                  <span className="font-semibold text-text-secondary">{s.count}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-[14px] font-semibold"><LocalizedText>Complaint Records</LocalizedText></h2>
          <QuarterlyExportButtons entries={report.entries} printHref={printHref} isMunicipal={isMunicipal} />
        </div>
        {report.entries.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13px] text-text-muted"><LocalizedText>No complaints match the selected period and filters.</LocalizedText></p>
        ) : (
          <div className="max-h-[520px] overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-[13px]">
              <thead className="sticky top-0 bg-[var(--gray-50)]">
                <tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-text-muted">
                  <th className="px-3 py-2.5 font-semibold">Ref. No.</th>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                  <th className="px-3 py-2.5 font-semibold">Complainant</th>
                  <th className="px-3 py-2.5 font-semibold">Respondent</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  {isMunicipal && <th className="px-3 py-2.5 font-semibold">Barangay</th>}
                </tr>
              </thead>
              <tbody>
                {report.entries.map((e) => (
                  <tr key={e.id} className="border-b border-border-tint align-top hover:bg-[var(--gray-50)]">
                    <td className="px-3 py-2.5 font-medium text-text-primary whitespace-nowrap">{e.referenceNumber}</td>
                    <td className="px-3 py-2.5 text-text-secondary whitespace-nowrap">{e.dateReceived}</td>
                    <td className="px-3 py-2.5 text-text-primary">{e.complainantName}</td>
                    <td className="px-3 py-2.5 text-text-primary">{e.respondentName}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{e.category}</td>
                    <td className="px-3 py-2.5"><LogbookStatusBadge status={e.finalStatus} /></td>
                    {isMunicipal && <td className="px-3 py-2.5 text-text-secondary whitespace-nowrap">{e.barangayName ?? "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
