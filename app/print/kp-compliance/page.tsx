import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MunicipalSeal } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KpComplianceTable } from "@/components/kp/kp-compliance-table";
import { KpReportPrintButton } from "@/components/kp/kp-report-export";
import { getSession } from "@/lib/session-server";
import { loadKpComplianceReport } from "@/lib/kp-report";
import { InsetNotice } from "@/components/ui/surface";
import { manilaYear } from "@/lib/manila-date";

export const metadata: Metadata = { title: "KP Compliance Print | BaraAction" };
export const dynamic = "force-dynamic";

export default async function PrintKpCompliancePage({ searchParams }: { searchParams: Promise<{ year?: string; quarter?: string; savings?: string }> }) {
  const query = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/reports/kp-compliance");
  if (session.role === "resident") redirect("/resident");
  const year = Number(query.year ?? manilaYear());
  const quarter = Number(query.quarter ?? 1);
  const savingsText = query.savings?.trim() ?? "";
  const savings = savingsText ? Number(savingsText) : null;
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(quarter) || quarter < 1 || quarter > 4 || (savings !== null && (!Number.isFinite(savings) || savings < 0))) {
    return <InsetNotice tone="warning"><p role="alert">Invalid report filters.</p></InsetNotice>;
  }
  const result = await loadKpComplianceReport(session, year, quarter as 1 | 2 | 3 | 4, savings);
  return <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
    <KpReportPrintButton valid={result.report.valid} />
    {!result.report.valid && <div className="mx-auto mb-4 max-w-[1200px] print:hidden"><InsetNotice tone="warning"><p role="alert" className="text-[13px] font-medium">Validation mismatch: staff must review this report before printing.</p></InsetNotice></div>}
    <article className="print-document mx-auto max-w-[1200px] border border-border bg-white px-6 py-8 print:border-0 print:max-w-none print:px-0 print:py-0">
      <header className="text-center">
        <div className="flex items-center justify-center gap-4"><MunicipalSeal size={58} className="rounded-full bg-white" /><div className="text-left"><p className="text-[12px]">Republic of the Philippines</p><p className="text-[13px] font-semibold text-brand-navy">Municipality of Lidlidda, Ilocos Sur</p><BrandArtwork variant="horizontal" alt="BaraAction — Community Complaint Management" className="mt-2 w-[148px]" /></div></div>
        <div className="mx-auto mt-4 h-px w-24 bg-brand-gold" aria-hidden="true" />
        <h1 className="mt-5 text-[18px] font-bold uppercase tracking-wide text-brand-navy"><LocalizedText>KP Compliance Report</LocalizedText></h1>
        <p className="mt-1 text-[12.5px]">{quarter === 1 ? "1st" : quarter === 2 ? "2nd" : quarter === 3 ? "3rd" : "4th"} Quarter {year} · {result.scopedBarangayId ? "Barangay-admin copy" : "Lidlidda municipal copy"}</p>
      </header>
      <div className="mt-6"><KpComplianceTable report={result.report} rows={result.rows} /></div>
      <footer className="mt-6 border-t border-border pt-3 text-[10px] text-text-muted"><p>BaraAction · Generated from authorized KP case records · Manual savings is not calculated.</p></footer>
    </article>
  </div>;
}
