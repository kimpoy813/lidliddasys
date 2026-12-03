import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ChartPanel, ChartLegend } from "@/components/charts/chart-card";
import {
  MonthlyFrequencyChart,
  CategoryBarChart,
  BarangayBarChart,
  StatusDonut,
} from "@/components/charts/monthly-chart";
import {
  complaints,
  countByCategory,
  countByBarangay,
  monthlyFrequency,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Data Analytics | BaraAction",
};

const channelData = [
  { label: "Online", value: complaints.filter((c) => c.channel === "Online").length, color: "#2346A0" },
  { label: "Walk-in", value: complaints.filter((c) => c.channel === "Walk-in").length, color: "#D2A52C" },
];

const statusData = [
  { status: "Submitted", count: complaints.filter((c) => c.status === "Submitted").length, color: "#2346A0" },
  { status: "Under Review", count: complaints.filter((c) => c.status === "Under Review").length, color: "#65469C" },
  { status: "Assigned", count: complaints.filter((c) => c.status === "Assigned").length, color: "#17657A" },
  { status: "In Progress", count: complaints.filter((c) => c.status === "In Progress").length, color: "#D2A52C" },
  { status: "Resolved", count: complaints.filter((c) => c.status === "Resolved").length, color: "#28734A" },
  { status: "Closed", count: complaints.filter((c) => c.status === "Closed").length, color: "#8995A8" },
  { status: "Rejected", count: complaints.filter((c) => c.status === "Rejected").length, color: "#B4232D" },
  { status: "Reopened", count: complaints.filter((c) => c.status === "Reopened").length, color: "#9A5B12" },
];

export default function AnalyticsPage() {
  const barangayRows = countByBarangay();
  const categoryData = countByCategory();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data analytics"
        description="Descriptive figures from the complaint records you are authorized to view. Reporting period: October 2025 to March 2026."
      >
        <Select aria-label="Reporting period" className="h-9 w-[180px] text-[14px]">
          <option>October 2025 – March 2026</option>
          <option>January – March 2026</option>
          <option>2025</option>
        </Select>
        <a href="/api/export/complaints" download>
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Export Data
          </Button>
        </a>
      </PageHeader>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description="Complaints received per month by submission channel"
        >
          <MonthlyFrequencyChart data={monthlyFrequency} />
        </ChartPanel>
        <ChartPanel title="Submission channel" description="Online versus walk-in complaints">
          <div className="flex items-center justify-center py-4">
            <ChartLegend items={channelData} />
          </div>
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex h-4 overflow-hidden border border-border">
              {channelData.map((c) => (
                <div
                  key={c.label}
                  style={{
                    width: `${(c.value / complaints.length) * 100}%`,
                    backgroundColor: c.color,
                  }}
                />
              ))}
            </div>
            <p className="mt-2.5 text-[13.5px] text-text-secondary">
              Total of <span className="tnum font-semibold">{complaints.length}</span>{" "}
              complaints in the current records.
            </p>
          </div>
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <ChartPanel title="Complaints by barangay" description="Total recorded complaints per barangay">
          <BarangayBarChart data={barangayRows.map((r) => ({ barangay: r.barangay, total: r.total }))} />
        </ChartPanel>
        <ChartPanel title="Complaints by category" description="Volume across complaint categories">
          <CategoryBarChart data={categoryData} />
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-[1fr_1.5fr] gap-6">
        <ChartPanel title="Status distribution" description="Current status of all complaints">
          <StatusDonut data={statusData.filter((s) => s.count > 0)} />
        </ChartPanel>

        {/* Accessible tabular alternative */}
        <ChartPanel title="Tabular summary" description="Exact values by barangay and status">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Barangay</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Pending</th>
                  <th className="text-right">In Progress</th>
                  <th className="text-right">Resolved</th>
                  <th className="text-right">Closed</th>
                </tr>
              </thead>
              <tbody>
                {barangayRows.map((row) => (
                  <tr key={row.barangay}>
                    <td className="font-medium">{row.barangay}</td>
                    <td className="tnum text-right">{row.total}</td>
                    <td className="tnum text-right text-text-secondary">{row.pending}</td>
                    <td className="tnum text-right text-text-secondary">{row.inProgress}</td>
                    <td className="tnum text-right text-text-secondary">{row.resolved}</td>
                    <td className="tnum text-right text-text-secondary">{row.closed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartPanel>
      </div>

      <p className="border-t border-border pt-4 text-[13.5px] text-text-secondary">
        These figures are descriptive and come only from recorded complaint data.
        The system does not generate predictive or automated assessments.
      </p>
    </div>
  );
}