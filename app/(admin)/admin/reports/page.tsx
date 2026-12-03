import type { Metadata } from "next";
import Link from "next/link";
import { Printer, Calendar, FileBarChart } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { barangays } from "@/lib/data";

export const metadata: Metadata = {
  title: "Reports | BaraAction",
};

const reports = [
  {
    title: "Municipal Complaint Summary",
    description:
      "Consolidated complaint statistics, status distribution, and barangay comparison for the selected period.",
    period: "March 2026",
    type: "Municipal",
  },
  {
    title: "Barangay Complaint Report",
    description:
      "Detailed complaint records and actions taken for a specific barangay.",
    period: "March 2026",
    type: "Barangay",
  },
  {
    title: "Complaint Category Analysis",
    description:
      "Descriptive breakdown of complaints by category, channel, and resolution status.",
    period: "January to March 2026",
    type: "Analytical",
  },
  {
    title: "Personnel Assignment Report",
    description:
      "Summary of complaint assignments and documented actions by personnel.",
    period: "March 2026",
    type: "Administrative",
  },
  {
    title: "Audit Trail Report",
    description:
      "Log of significant system actions performed by authorized users.",
    period: "1 to 15 March 2026",
    type: "Compliance",
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Generate printable administrative reports from the complaint records you are authorized to view."
      />

      <div className="rounded-lg border border-border bg-surface shadow-xs p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
          <div className="flex-1">
            <label htmlFor="report-type" className="mb-1.5 block text-[14px] font-semibold text-text-primary">
              Report type
            </label>
            <Select id="report-type">
              <option>Municipal Complaint Summary</option>
              <option>Barangay Complaint Report</option>
              <option>Complaint Category Analysis</option>
              <option>Personnel Assignment Report</option>
              <option>Audit Trail Report</option>
            </Select>
          </div>
          <div className="flex-1">
            <label htmlFor="report-period" className="mb-1.5 block text-[14px] font-semibold text-text-primary">
              Reporting period
            </label>
            <Select id="report-period">
              <option>March 2026</option>
              <option>February 2026</option>
              <option>January to March 2026</option>
              <option>October 2025 to March 2026</option>
            </Select>
          </div>
          <div className="flex-1">
            <label htmlFor="report-barangay" className="mb-1.5 block text-[14px] font-semibold text-text-primary">
              Barangay
            </label>
            <Select id="report-barangay">
              <option>All barangays</option>
              {barangays.map((b) => (
                <option key={b.id}>{b.name}</option>
              ))}
            </Select>
          </div>
          <Link href="/print/report">
            <Button size="lg">
              <Printer size={16} aria-hidden="true" />
              Generate report
            </Button>
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Available reports
          </h2>
        </div>
        <ul className="divide-y divide-[#F2F4F7]">
          {reports.map((report) => (
            <li
              key={report.title}
              className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-4 py-3"
            >
              <FileBarChart size={20} className="text-brand-blue shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-semibold text-text-primary">
                    {report.title}
                  </h3>
                  <span className="rounded-md bg-[#F2F4F7] px-1.5 py-0.5 text-[12.5px] font-medium text-text-secondary">
                    {report.type}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-text-secondary">
                  {report.description}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="tnum inline-flex items-center gap-1.5 text-[13px] text-text-muted">
                  <Calendar size={13} aria-hidden="true" />
                  {report.period}
                </span>
                <Link href="/print/report">
                  <Button variant="secondary" size="sm">
                    <Printer size={14} aria-hidden="true" />
                    Generate
                  </Button>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-[12.5px] text-text-muted">
        Generated reports include the municipal seal, reporting period, and
        generation date. Reports are formatted for A4 printing.
      </p>
    </div>
  );
}