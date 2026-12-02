import type { Metadata } from "next";
import { MunicipalSeal } from "@/components/brand/seal";
import {
  barangays,
  complaints,
  countByCategory,
  countByBarangay,
} from "@/lib/data";
import { ReportControls } from "./report-controls";

export const metadata: Metadata = {
  title: "Municipal Complaint Summary | BaraAction",
};

export default function PrintReportPage() {
  const barangayRows = countByBarangay();
  const categoryData = countByCategory();
  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === "Resolved").length;
  const closed = complaints.filter((c) => c.status === "Closed").length;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Reopened"].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) =>
    ["Assigned", "In Progress"].includes(c.status)
  ).length;

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <ReportControls />

      <article className="mx-auto max-w-[794px] bg-white px-12 py-10 shadow-md print:shadow-none print:max-w-none print:px-0 print:py-0">
        <header>
          <div className="flex items-center gap-4">
            <MunicipalSeal size={62} />
            <div>
              <p className="text-[11.5px] text-[#526071]">Republic of the Philippines</p>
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
                Municipal Complaint Summary
              </h1>
              <p className="mt-1 text-[12px] text-[#526071]">
                Reporting period: January – March 2026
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
          <table className="mt-2.5 w-full border-collapse text-[11.5px]">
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
                <tr key={label} className={i % 2 === 0 ? "bg-[#F8F9FB]" : ""}>
                  <td className="border border-[#DDE2E9] px-3 py-2 text-[#182230]">{label}</td>
                  <td className="tnum border border-[#DDE2E9] px-3 py-2 text-right font-semibold text-[#182230]">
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
              <tr className="bg-[#EDF1FA] text-brand-navy">
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-left font-semibold">Barangay</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Total</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Pending</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">In Progress</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Resolved</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Closed</th>
              </tr>
            </thead>
            <tbody>
              {barangayRows.map((row, i) => (
                <tr key={row.barangay} className={i % 2 === 0 ? "bg-[#F8F9FB]" : ""}>
                  <td className="border border-[#DDE2E9] px-2.5 py-1.5 text-[#182230]">{row.barangay}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.total}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.pending}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.inProgress}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.resolved}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.closed}</td>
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
              <tr className="bg-[#EDF1FA] text-brand-navy">
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-left font-semibold">Category</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Complaints</th>
                <th className="border border-[#DDE2E9] px-2.5 py-2 text-right font-semibold">Percentage</th>
              </tr>
            </thead>
            <tbody>
              {categoryData.map((row, i) => (
                <tr key={row.category} className={i % 2 === 0 ? "bg-[#F8F9FB]" : ""}>
                  <td className="border border-[#DDE2E9] px-2.5 py-1.5 text-[#182230]">{row.category}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">{row.count}</td>
                  <td className="tnum border border-[#DDE2E9] px-2.5 py-1.5 text-right">
                    {((row.count / total) * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-9 grid grid-cols-2 gap-10 text-[11.5px]">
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

        <footer className="mt-8 border-t border-[#DDE2E9] pt-3 text-[10px] text-[#64748B]">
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