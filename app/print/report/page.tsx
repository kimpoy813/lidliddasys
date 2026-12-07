import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { MunicipalSeal } from "@/components/brand/seal";
import { countByCategory, countByBarangay } from "@/lib/dataset";
import {
  getAuditTrail,
  getBarangays,
  getComplaints,
  getPersonnel,
} from "@/lib/repository";
import { ReportControls } from "./report-controls";

export const metadata: Metadata = {
  title: "Municipal Complaint Summary | BaraAction",
};

export const dynamic = "force-dynamic";

const reportTitles: Record<string, string> = {
  "municipal-summary": "Municipal Complaint Summary",
  "barangay-report": "Barangay Complaint Report",
  "category-analysis": "Complaint Category Analysis",
  "personnel-assignment": "Personnel Assignment Report",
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

  const [allComplaints, allBarangays, personnel, audit] = await Promise.all([
    getComplaints(),
    getBarangays(),
    getPersonnel(),
    getAuditTrail(),
  ]);

  // A barangay administrator prints their own barangay's report, whoever asks
  // for what: the scope comes from the session, not the URL.
  const barangays =
    session.role === "barangay_admin"
      ? allBarangays.filter((b) => b.id === session.barangayId)
      : allBarangays;
  const allComplaintsScoped =
    session.role === "barangay_admin"
      ? allComplaints.filter((c) => c.barangayId === session.barangayId)
      : allComplaints;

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
  const closed = complaints.filter((c) => c.status === "Closed").length;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Reopened"].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) =>
    ["Assigned", "Hearing Scheduled", "In Progress"].includes(c.status)
  ).length;

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <ReportControls />

      <article className="mx-auto max-w-[794px] bg-white px-12 py-10 shadow-md print:shadow-none print:max-w-none print:px-0 print:py-0">
        <header>
          <div className="flex items-center gap-4">
            <MunicipalSeal size={62} className="shrink-0 rounded-full bg-white" />
            <div>
              <p className="text-[11px] text-[#526071]">Republic of the Philippines</p>
              <p className="text-[13px] font-semibold text-brand-navy">
                Municipality of Lidlidda, Ilocos Sur
              </p>
              <p className="text-[11px] text-[#526071]">
                DILG Municipal Office · BaraAction Community Complaint Handling System
              </p>
            </div>
          </div>
          <div className="mt-4 h-[2px] bg-brand-gold" aria-hidden="true" />
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[18px] font-bold text-brand-navy uppercase tracking-wide">
                {reportTitles[report] ?? "Municipal Complaint Summary"}
              </h1>
              <p className="mt-1 text-[12.5px] text-[#526071]">
                Reporting period: {periodLabel}
                {scopedBarangay ? ` · ${scopedBarangay.name}` : ""}
              </p>
            </div>
            <div className="text-right text-[11px] text-[#64748B]">
              <p>Report generated</p>
              <p className="tnum font-medium text-[#182230]">
                {new Date().toISOString().slice(0, 10)}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-6">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
            I. Summary Statistics
          </h2>
          <table className="mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-brand-navy text-white">
                <th className="border border-brand-navy px-3 py-2 text-left font-semibold">Indicator</th>
                <th className="border border-brand-navy px-3 py-2 text-right font-semibold">Value</th>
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
            II. Complaint Distribution by Barangay
          </h2>
          <table className="mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#EEF4FF] text-brand-navy">
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Barangay</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Total</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Pending</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">In Progress</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Resolved</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Closed</th>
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
            III. Complaint Categories
          </h2>
          <table className="mt-2.5 w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#EEF4FF] text-brand-navy">
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Category</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Complaints</th>
                <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Percentage</th>
              </tr>
            </thead>
            <tbody>
              {categoryData.map((row, i) => (
                <tr key={row.category} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                  <td className="border border-[#E4E7EC] px-2.5 py-1.5 text-[#182230]">{row.category}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">{row.count}</td>
                  <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">
                    {total > 0 ? ((row.count / total) * 100).toFixed(1) : "0.0"}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {report === "personnel-assignment" && (
          <section className="mt-7">
            <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
              IV. Personnel Assignments
            </h2>
            <table className="mt-2.5 w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#EEF4FF] text-brand-navy">
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Personnel</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Role</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Barangay</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-right font-semibold">Assigned complaints</th>
                </tr>
              </thead>
              <tbody>
                {personnel.map((person, i) => (
                  <tr key={person.id} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5 text-[#182230]">{person.name}</td>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5">{person.role}</td>
                    <td className="border border-[#E4E7EC] px-2.5 py-1.5">
                      {barangays.find((b) => b.id === person.barangayId)?.name ?? "Municipal"}
                    </td>
                    <td className="tnum border border-[#E4E7EC] px-2.5 py-1.5 text-right">
                      {complaints.filter((c) => c.assignedTo === person.id).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {report === "audit-trail" && (
          <section className="mt-7">
            <h2 className="text-[13px] font-bold uppercase tracking-wide text-brand-navy">
              IV. Audit Trail Extract
            </h2>
            <table className="mt-2.5 w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#EEF4FF] text-brand-navy">
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Timestamp</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Actor</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Action</th>
                  <th className="border border-[#E4E7EC] px-2.5 py-2 text-left font-semibold">Target</th>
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
            <p className="text-[#526071]">Prepared by:</p>
            <div className="mt-9 border-t border-[#182230] pt-1.5">
              <p className="font-semibold text-[#182230]">Municipal Records Officer</p>
              <p className="text-[#64748B]">DILG Municipal Office</p>
            </div>
          </div>
          <div>
            <p className="text-[#526071]">Noted by:</p>
            <div className="mt-9 border-t border-[#182230] pt-1.5">
              <p className="font-semibold text-[#182230]">Municipal Local Government Operations Officer</p>
              <p className="text-[#64748B]">DILG Municipal Office</p>
            </div>
          </div>
        </section>

        <footer className="mt-8 border-t border-[#E4E7EC] pt-3 text-[10.5px] text-[#64748B]">
          <div className="flex justify-between">
            <span>
              BaraAction v1.0 · This report is generated from authorized system
              records.
            </span>
            <span>Page 1 of 1</span>
          </div>
        </footer>
      </article>
    </div>
  );
}