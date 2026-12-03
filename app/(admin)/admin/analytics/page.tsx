import type { Metadata } from "next";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/ui/card";
import { ChartPanel, ChartLegend } from "@/components/charts/chart-card";
import {
  MonthlyFrequencyChart,
  CategoryBarChart,
  StatusDonut,
} from "@/components/charts/monthly-chart";
import { AnalyticsPeriodSelect } from "@/components/admin/analytics-period";
import { CoverageMap } from "@/components/graphics/coverage-map";
import {
  countByCategory,
  countByBarangay,
  monthlyFrequency,
} from "@/lib/dataset";
import { getBarangays, getComplaints } from "@/lib/repository";
import type { Complaint } from "@/lib/types";

export const metadata: Metadata = {
  title: "Data Analytics | BaraAction",
};

const statusColors = STATUS_CHART_COLORS;

function buildChannelData(complaints: Complaint[]) {
  return [
    { label: "Online", value: complaints.filter((c) => c.channel === "Online").length, color: "#2551B8" },
    { label: "Walk-in", value: complaints.filter((c) => c.channel === "Walk-in").length, color: "#B54708" },
  ];
}

function buildStatusData(complaints: Complaint[]) {
  return Object.entries(statusColors).map(([status, color]) => ({
    status,
    count: complaints.filter((c) => c.status === status).length,
    color,
  }));
}

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);
  const channelData = buildChannelData(complaints);
  const statusData = buildStatusData(complaints);
  const barangayRows = countByBarangay(complaints, barangays);
  const categoryData = countByCategory(complaints);
  const frequency = monthlyFrequency(complaints);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data analytics"
        description="Figures from the complaint records you are authorized to view."
      >
        <AnalyticsPeriodSelect complaints={complaints} />
      </PageHeader>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description="Complaints received per month by submission channel"
        >
          <MonthlyFrequencyChart data={frequency} />
        </ChartPanel>
        <ChartPanel title="Submission channel" description="Online versus walk-in complaints">
          <div className="flex items-center justify-center py-4">
            <ChartLegend items={channelData} />
          </div>
          <div className="mt-4 pt-4 border-t border-border-tint">
            <div className="flex h-3 overflow-hidden rounded-full">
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
            <p className="mt-3 text-[12.5px] text-text-muted">
              <span className="tnum font-semibold text-text-primary">{complaints.length}</span>{" "}
              records in total.
            </p>
          </div>
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <ChartPanel title="Coverage by barangay" description="Every participating barangay at once">
          <CoverageMap
            barangays={barangays.map((b) => ({ id: b.id, name: b.name, district: b.district }))}
            counts={Object.fromEntries(barangayRows.map((r) => [r.barangay, r.total]))}
          />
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

      <p className="border-t border-border pt-4 text-[12px] text-text-muted">
        Descriptive figures only, drawn from recorded complaints. No predictive or
        automated assessments are generated.
      </p>
    </div>
  );
}