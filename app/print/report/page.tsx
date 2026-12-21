import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { MunicipalSeal } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import { countByCategory, countByBarangay } from "@/lib/dataset";
import { getAuditTrail, getBarangays, getComplaints } from "@/lib/repository";
import { scopeFor, scopeComplaints } from "@/lib/scope";
import { ReportControls } from "./report-controls";
import { LocalizedText } from "@/components/i18n/language-provider";
import { manilaToday } from "@/lib/manila-date";


export const metadata: Metadata = {
  title: "Municipal Complaint Summary | BaraAction",
};

export const dynamic = "force-dynamic";

const reportTitles: Record<string, string> = {
  "municipal-summary": "Municipal Complaint Summary",
  "barangay-report": "Barangay Complaint Report",
  "category-analysis": "Complaint Category Analysis",
  "audit-trail": "Audit Trail Report",
};

export default async function PrintReportPage({
  searchParams,
}: {
  searchParams: Promise<{ report?: string; barangayId?: string; from?: string; to?: string }>;
}) {
  const { report = "municipal-summary", barangayId, from, to } = await searchParams;

  // The period was previously a line of fixed text on a printed document, which
  // is worse than no label: it asserts a range the figures may not cover. The
  // range is now whatever the request says, and the label is derived from it.
  const parseDate = (value?: string) => {
    if (!value) return null;
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const fromDate = parseDate(from);
  const toDate = parseDate(to);
  const formatPeriod = (d: Date) =>
    d.toLocaleDateString("en-PH", { day: "numeric", month: "short", year: "numeric" });
  const periodLabel =
    fromDate && toDate
      ? `${formatPeriod(fromDate)} – ${formatPeriod(toDate)}`
      : fromDate
        ? `From ${formatPeriod(fromDate)}`
        : toDate
          ? `Up to ${formatPeriod(toDate)}`
          : "All records to date";
  // Municipal reports carry every barangay's records, so they are staff-only.
  // An anonymous visitor could previously print the whole register.
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/reports");
  if (session.role === "resident") redirect("/resident");
  if (report === "audit-trail" && session.role !== "super_admin") redirect("/admin/reports");

  const [allComplaints, allBarangays, audit] = await Promise.all([
    getComplaints(session.role === "barangay_admin" ? { barangayId: session.barangayId ?? "" } : {}),
    getBarangays(),
    session.role === "super_admin" && report === "audit-trail" ? getAuditTrail() : Promise.resolve([]),
  ]);

  // A barangay administrator prints their own barangay's report, whoever asks
  // for what: the scope comes from the session, not the URL — the same rule the
  // workspace pages now use, resolved in one place.
  const scope = scopeFor(session);
  const barangays =
    scope.kind === "barangay"
      ? allBarangays.filter((b) => b.id === scope.barangayId)
      : allBarangays;
  const allComplaintsScoped = scopeComplaints(scope, allComplaints);

  const scopedBarangay = barangays.find((b) => b.id === barangayId);
  const complaints = allComplaintsScoped.filter((c) => {
    if (scopedBarangay && c.barangayId !== scopedBarangay.id) return false;
    const filed = new Date(c.dateFiled);
    if (Number.isNaN(filed.getTime())) return true;
    if (fromDate && filed < fromDate) return false;
    if (toDate && filed > toDate) return false;
    return true;
  });

  const barangayRows = countByBarangay(complaints, barangays);
  const categoryData = countByCategory(complaints);
  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === "Resolved").length;
  const closed = 0;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Reopened"].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) =>
    ["Assigned", "Hearing Scheduled", "In Progress"].includes(c.status)
  ).length;

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <ReportControls />

      <article className="print-document mx-auto max-w-[794px] border border-border bg-white px-12 py-10 print:border-0 print:max-w-none print:px-0 print:py-0">
        <header>
          <div className="flex items-center gap-4">
            <MunicipalSeal size={62} className="shrink-0 rounded-full bg-white" />
            <div>
              <p className="text-[11px] text-[#526071]"><LocalizedText>Republic of the Philippines</LocalizedText></p>
              <p className="text-[13px] font-semibold text-brand-navy">
                <LocalizedText>Municipality of Lidlidda, Ilocos Sur
              </LocalizedText></p>
              <p className="text-[11px] text-[#526071]">
                <LocalizedText>DILG Municipal Office
              </LocalizedText></p>
              <BrandArtwork
                variant="horizontal"
                alt="BaraAction — Community Complaint Management"
                className="mt-2 w-[148px]"
              />
            </div>
          </div>
          <div className="mt-4 h-[2px] bg-brand-gold" aria-hidden="true" />
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[18px] font-bold text-brand-navy uppercase tracking-wide">
                {reportTitles[report] ?? "Municipal Complaint Summary"}
              </h1>
              <p className="mt-1 text-[12.5px] text-[#526071]">
                <LocalizedText>Reporting period: </LocalizedText>{periodLabel}
                {scopedBarangay ? ` · ${scopedBarangay.name}` : ""}
              </p>
            </div>
            <div className="text-right text-[11px] text-[#64748B]">
              <p><LocalizedText>Report generated</LocalizedText></p>
              <p className="tnum font-medium text-[#182230]">
                {manilaToday()}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-6">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
            <LocalizedText>I. Summary Statistics
          </LocalizedText></h2>
          <table className="mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-brand-navy text-white">
                <th className="border border-brand-navy px-3 py-2 text-left font-semibold"><LocalizedText>Indicator</LocalizedText></th>
                <th className="border border-brand-navy px-3 py-2 text-right font-semibold"><LocalizedText>Value</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Participating Barangays", barangays.length],
                ["Total Complaints Received", total],
                ["Pending Complaints", pending],
                ["Complaints In Progress", inProgress],
                ["Resolved Complaints", resolved],
                ["Closed Complaints", closed],
              ].map(([label, value], i) => (
                <tr key={label} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                  <td className="border border-[#E4E7EC] px-3 py-2 text-[#182230]">{label}</td>
                  <td className="tnum border border-[#E4E7EC] px-3 py-2 text-right font-semibold text-[#182230]">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-7">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
            <LocalizedText>II. Complaint Distribution by Barangay
          </LocalizedText></h2>
          <table className="print-distribution-table mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#EEF4FF] text-brand-navy">
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Barangay</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Total</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Pending</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>In Progress</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Resolved</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Closed</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {barangayRows.map((row, i) => (
                <tr key={row.barangay} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                  <td className="border border-[#E4E7EC] px-2.5 py-1.5 text-[#182230]">{row.barangay}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.total}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.pending}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.inProgress}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.resolved}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.closed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-7">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
            <LocalizedText>III. Complaint Categories
          </LocalizedText></h2>
          <table className="mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#EEF4FF] text-brand-navy">
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Category</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Complaints</LocalizedText></th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold"><LocalizedText>Percentage</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {categoryData.map((row, i) => (
                <tr key={row.category} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                  <td className="border border-[#E4E7EC] px-2.5 py-1.5 text-[#182230]">{row.category}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.count}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">
                    {total > 0 ? ((row.count / total) * 100).toFixed(1) : "0.0"}<LocalizedText>%
                  </LocalizedText></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {report === "audit-trail" && (
          <section className="mt-7">
            <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
              <LocalizedText>IV. Audit Trail Extract
            </LocalizedText></h2>
            <table className="mt-2.5 w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#EEF4FF] text-brand-navy">
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Timestamp</LocalizedText></th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Actor</LocalizedText></th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Action</LocalizedText></th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold"><LocalizedText>Target</LocalizedText></th>
                </tr>
              </thead>
              <tbody>
                {audit.slice(0, 10).map((entry, i) => (
                  <tr key={entry.id} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                    <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5">{entry.timestamp}</td>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5">{entry.actor}</td>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5">{entry.action}</td>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5">{entry.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className="mt-9 grid grid-cols-2 gap-10 text-[11px]">
          <div>
            <p className="text-[#526071]"><LocalizedText>Prepared by:</LocalizedText></p>
            <div className="mt-9 border-t border-[#182230] pt-1.5">
              <p className="font-semibold text-[#182230]"><LocalizedText>Municipal Records Officer</LocalizedText></p>
              <p className="text-[#64748B]"><LocalizedText>DILG Municipal Office</LocalizedText></p>
            </div>
          </div>
          <div>
            <p className="text-[#526071]"><LocalizedText>Noted by:</LocalizedText></p>
            <div className="mt-9 border-t border-[#182230] pt-1.5">
              <p className="font-semibold text-[#182230]"><LocalizedText>Municipal Local Government Operations Officer</LocalizedText></p>
              <p className="text-[#64748B]"><LocalizedText>DILG Municipal Office</LocalizedText></p>
            </div>
          </div>
        </section>

        <footer className="mt-8 border-t border-[#E4E7EC] pt-3 text-[10.5px] text-[#64748B]">
          <div>
            <span>
              <LocalizedText>BaraAction v1.0 · This report is generated from authorized system
              records.
            </LocalizedText></span>
          </div>
        </footer>
      </article>
    </div>
  );
}