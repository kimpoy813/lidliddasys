import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KpComplianceTable } from "@/components/kp/kp-compliance-table";
import { KpReportExportLinks } from "@/components/kp/kp-report-export";
import { getSession } from "@/lib/session-server";
import { loadKpComplianceReport } from "@/lib/kp-report";
import { InsetNotice } from "@/components/ui/surface";
import { manilaYear } from "@/lib/manila-date";

export const metadata: Metadata = { title: "KP Compliance Report | BaraAction" };
export const dynamic = "force-dynamic";

export default async function KpCompliancePage({ searchParams }: { searchParams: Promise<{ year?: string; quarter?: string; savings?: string }> }) {
  const query = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/reports/kp-compliance");
  if (session.role === "resident") redirect("/resident");
  const year = Number(query.year ?? manilaYear());
  const quarter = Number(query.quarter ?? 1);
  const savingsText = query.savings?.trim() ?? "";
  const savings = savingsText ? Number(savingsText) : null;
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(quarter) || quarter < 1 || quarter > 4 || (savings !== null && (!Number.isFinite(savings) || savings < 0))) {
    return <InsetNotice tone="warning"><p role="alert" className="text-[13px]">Choose a valid year, quarter, and non-negative manual savings value.</p></InsetNotice>;
  }
  const result = await loadKpComplianceReport(session, year, quarter as 1 | 2 | 3 | 4, savings);
  const params = new URLSearchParams({ year: String(year), quarter: String(quarter) });
  if (savingsText) params.set("savings", savingsText);
  const queryString = params.toString();
  const scopeLabel = result.scopedBarangayId ? "this barangay only" : "Lidlidda municipal and barangay rows";
  return <div className="space-y-5">
    <PageHeader icon={<BrandGraphicIcon name="reports" size={28} />} title="KP compliance report" description={<LocalizedText message="Quarter and year filters with {scope} copies." values={{ scope: scopeLabel }} />} />
    <form action="/admin/reports/kp-compliance" className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4">
      <div><label htmlFor="kp-report-year" className="mb-1.5 block text-[13px] font-medium"><LocalizedText>Year</LocalizedText></label><input id="kp-report-year" name="year" type="number" min="2000" max="2100" defaultValue={year} className="form-control-size form-control-text rounded-md border border-border-strong bg-surface px-3" /></div>
      <div><label htmlFor="kp-report-quarter" className="mb-1.5 block text-[13px] font-medium"><LocalizedText>Quarter</LocalizedText></label><select id="kp-report-quarter" name="quarter" defaultValue={quarter} className="form-control-size form-control-text rounded-md border border-border-strong bg-surface px-3">{[1, 2, 3, 4].map((value) => <option key={value} value={value}>Q{value}</option>)}</select></div>
      <div><label htmlFor="kp-report-savings" className="mb-1.5 block text-[13px] font-medium"><LocalizedText>Estimated savings (manual PHP)</LocalizedText></label><input id="kp-report-savings" name="savings" type="number" min="0" step="0.01" defaultValue={savingsText} placeholder="Not entered" className="form-control-size form-control-text rounded-md border border-border-strong bg-surface px-3" /></div>
      <button type="submit" className="touch-target-compact rounded-md bg-brand-blue px-4 py-2 text-[13px] font-medium text-white"><LocalizedText>Apply filters</LocalizedText></button>
    </form>
    {!result.report.valid && <InsetNotice tone="warning" className="px-4 py-3"><p role="alert" className="text-[13px] font-medium"><LocalizedText>Validation mismatch: review the figures before export or print.</LocalizedText></p></InsetNotice>}
    <KpReportExportLinks csvHref={`/api/reports/kp-compliance?${queryString}&format=csv`} printHref={`/print/kp-compliance?${queryString}`} valid={result.report.valid} />
    <KpComplianceTable report={result.report} rows={result.rows} />
  </div>;
}
