import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { MunicipalSeal } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import { buildQuarterlyReport, quarterLabel, type QuarterSelection } from "@/lib/quarterly";
import type { LogbookDisposition } from "@/lib/logbook";
import { getBarangays } from "@/lib/repository";
import { scopeFor, scopeBarangayName } from "@/lib/scope";
import { manilaToday } from "@/lib/manila-date";
import { LocalizedText } from "@/components/i18n/language-provider";
import { QuarterlyPrintControls } from "./print-controls";

export const metadata: Metadata = { title: "Quarterly Report | BaraAction" };
export const dynamic = "force-dynamic";

export default async function PrintQuarterlyReportPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; quarter?: string; category?: string; status?: string; barangay?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/quarterly-reports");
  if (session.role === "resident") redirect("/resident");

  const scope = scopeFor(session);
  const allBarangays = await getBarangays();
  const isMunicipal = scope.kind === "municipal";

  let barangayId: string | undefined;
  let barangayName: string | null = null;
  if (scope.kind === "barangay") {
    barangayId = scope.barangayId;
    barangayName = scopeBarangayName(scope, allBarangays);
  } else if (params.barangay) {
    const match = allBarangays.find((b) => b.name === params.barangay);
    if (match) {
      barangayId = match.id;
      barangayName = match.name;
    }
  }

  const currentYear = Number(manilaToday().slice(0, 4));
  const year = Number(params.year) || currentYear;
  const quarterRaw = params.quarter ?? "all";
  const quarter: QuarterSelection = quarterRaw === "all" ? "all" : ((Number(quarterRaw) as QuarterSelection) || "all");
  const category = params.category || "All";
  const status = (params.status as LogbookDisposition | "All") || "All";

  const report = await buildQuarterlyReport(
    { year, quarter, category, status },
    barangayId,
    barangayName ?? undefined
  );

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <QuarterlyPrintControls />

      <article className="print-document mx-auto max-w-[794px] border border-border bg-white px-12 py-10 print:border-0 print:max-w-none print:px-0 print:py-0">
        <header className="mb-6 flex items-start gap-4 border-b border-border pb-4">
          <MunicipalSeal size={58} className="shrink-0 rounded-full bg-white" />
          <div>
            <p className="text-[11px] text-[#526071]"><LocalizedText>Republic of the Philippines</LocalizedText></p>
            <p className="text-[13px] font-semibold text-brand-navy"><LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText></p>
            <p className="text-[11px] text-[#526071]"><LocalizedText>DILG Municipal Office</LocalizedText></p>
            <BrandArtwork variant="horizontal" alt="BaraAction" className="mt-2 w-[140px]" />
          </div>
          <div className="ml-auto text-right text-[11px] text-[#526071]">
            <p className="font-semibold text-text-primary"><LocalizedText>Quarterly Complaint Report</LocalizedText></p>
            <p>{barangayName ?? "All Participating Barangays"}</p>
            <p>{report.periodLabel} {year}</p>
            <p>Generated: {manilaToday()}</p>
          </div>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Received", report.totalReceived],
            ["Pending", report.totalPending],
            ["Resolved", report.totalResolved],
            ["Referred to KP", report.totalReferred],
            ["Settled", report.totalSettled],
            ["Not Settled", report.totalUnsettled],
            ["Other Dispositions", report.totalOtherDispositions],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-md border border-border bg-[var(--gray-50)] p-3 text-center">
              <p className="text-[10.5px] uppercase tracking-wide text-[#526071]">{label as string}</p>
              <p className="text-[20px] font-semibold text-text-primary">{value as number}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-2 text-[13px] font-semibold text-text-primary"><LocalizedText>Complaints by Category</LocalizedText></h2>
        <table className="mb-5 w-full border-collapse text-[11.5px]">
          <tbody>
            <tr>
              <th className="border border-border bg-[#F1F4F8] px-2 py-1.5 text-left font-semibold text-[#526071]">Category</th>
              <th className="border border-border bg-[#F1F4F8] px-2 py-1.5 text-right font-semibold text-[#526071]">Count</th>
            </tr>
            {report.byCategory.length === 0 ? (
              <tr><td className="border border-border px-2 py-1.5" colSpan={2}><LocalizedText>None</LocalizedText></td></tr>
            ) : (
              report.byCategory.map((c) => (
                <tr key={c.category}>
                  <td className="border border-border px-2 py-1.5">{c.category}</td>
                  <td className="border border-border px-2 py-1.5 text-right">{c.count}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <h2 className="mb-2 text-[13px] font-semibold text-text-primary"><LocalizedText>Complaint Records</LocalizedText></h2>
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-[#F1F4F8] text-left text-[10.5px] uppercase tracking-wide text-[#526071]">
              <th className="border border-border px-2 py-1.5 font-semibold">Ref. No.</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Date</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Complainant</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Respondent</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Category</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Status</th>
              {isMunicipal && barangayName === null && <th className="border border-border px-2 py-1.5 font-semibold">Barangay</th>}
            </tr>
          </thead>
          <tbody>
            {report.entries.map((e) => (
              <tr key={e.id}>
                <td className="border border-border px-2 py-1.5 font-medium">{e.referenceNumber}</td>
                <td className="border border-border px-2 py-1.5">{e.dateReceived}</td>
                <td className="border border-border px-2 py-1.5">{e.complainantName}</td>
                <td className="border border-border px-2 py-1.5">{e.respondentName}</td>
                <td className="border border-border px-2 py-1.5">{e.category}</td>
                <td className="border border-border px-2 py-1.5">{e.finalStatus}</td>
                {isMunicipal && barangayName === null && <td className="border border-border px-2 py-1.5">{e.barangayName ?? "—"}</td>}
              </tr>
            ))}
            {report.entries.length === 0 && (
              <tr>
                <td colSpan={isMunicipal && barangayName === null ? 7 : 6} className="border border-border px-2 py-3 text-center text-[#6b7688]">
                  <LocalizedText>No complaints in this period.</LocalizedText>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </article>
    </div>
  );
}
