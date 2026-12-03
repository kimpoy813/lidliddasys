import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  FileText,
  Clock3,
  Loader,
  CheckCircle2,
  Archive,
  Download,
} from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Stat, StatRow } from "@/components/admin/stat";
import { ChartPanel } from "@/components/charts/chart-card";
import {
  MonthlyFrequencyChart,
  CategoryBarChart,
  BarangayBarChart,
  StatusDonut,
} from "@/components/charts/monthly-chart";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  countByCategory,
  countByBarangay,
  monthlyFrequency,
} from "@/lib/dataset";
import { getBarangays, getComplaints } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Municipal Overview | BaraAction",
};

const statusColors: Record<string, string> = {
  Submitted: "#2551B8",
  "Under Review": "#5925A8",
  Assigned: "#0E5C72",
  "In Progress": "#B54708",
  Resolved: "#067647",
  Closed: "#98A2B3",
  Rejected: "#B42318",
  Reopened: "#9A4A07",
};

export const dynamic = "force-dynamic";

export default async function MunicipalOverviewPage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);
  const total = complaints.length;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Reopened"].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) =>
    ["Assigned", "In Progress"].includes(c.status)
  ).length;
  const resolved = complaints.filter((c) => c.status === "Resolved").length;
  const closed = complaints.filter((c) => c.status === "Closed").length;
  const barangayRows = countByBarangay(complaints, barangays);
  const categoryData = countByCategory(complaints);
  const statusData = Object.entries(statusColors).map(([status, color]) => ({
    status,
    color,
    count: complaints.filter((c) => c.status === status).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Municipal Overview"
        description="Monitor complaint handling activities across participating barangays."
      >
        <Select aria-label="Date range" className="h-9 w-[150px] text-[14px]">
          <option>January – March 2026</option>
          <option>February 2026</option>
          <option>March 2026</option>
          <option>Last 12 months</option>
        </Select>
        <Select aria-label="Barangay filter" className="h-9 w-[160px] text-[14px]">
          <option>All barangays</option>
          {barangays.map((b) => (
            <option key={b.id}>{b.name}</option>
          ))}
        </Select>
        <Link href="/admin/reports">
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Export Report
          </Button>
        </Link>
      </PageHeader>

      <StatRow>
        <Stat label="Participating Barangays" value={barangays.length} detail="All active" icon={Building2} accent="navy" />
        <Stat label="Total Complaints" value={total} detail="Current period" icon={FileText} accent="blue" />
        <Stat label="Pending Complaints" value={pending} detail="Submitted, review, reopened" icon={Clock3} accent="gold" />
        <Stat label="In Progress" value={inProgress} detail="Assigned and ongoing" icon={Loader} accent="blue" />
        <Stat label="Resolved Complaints" value={resolved} detail="Awaiting confirmation" icon={CheckCircle2} accent="green" />
        <Stat label="Closed Complaints" value={closed} detail="Completed records" icon={Archive} accent="navy" />
      </StatRow>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description="Complaints received by submission channel"
        >
          <MonthlyFrequencyChart data={monthlyFrequency(complaints)} />
        </ChartPanel>

        <ChartPanel
          title="Complaint status distribution"
          description="Current status of all recorded complaints"
        >
          <StatusDonut data={statusData.filter((s) => s.count > 0)} />
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <ChartPanel
          title="Complaint distribution by barangay"
          description="Total complaints per participating barangay"
        >
          <BarangayBarChart data={barangayRows.map((r) => ({ barangay: r.barangay, total: r.total }))} />
        </ChartPanel>
        <ChartPanel
          title="Most frequently reported categories"
          description="Complaint volume by category"
        >
          <CategoryBarChart data={categoryData} />
        </ChartPanel>
      </div>

      {/* Barangay monitoring table: central element */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              Barangay monitoring
            </h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              Complaint handling summary by participating barangay
            </p>
          </div>
          <Link
            href="/admin/barangays"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
          >
            Manage barangays
          </Link>
        </div>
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
                <th>Latest Activity</th>
                <th className="text-right">Action</th>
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
                  <td className="tnum text-text-secondary">{row.latest}</td>
                  <td className="text-right">
                    <Link
                      href="/admin/complaints"
                      className="text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Recent complaint records
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tracking Number</th>
                <th>Complaint</th>
                <th>Barangay</th>
                <th>Date Filed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {complaints.slice(0, 6).map((c) => (
                <tr key={c.id}>
                  <td className="tnum font-medium text-brand-blue">
                    <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                      {c.trackingNumber}
                    </Link>
                  </td>
                  <td className="max-w-[320px] truncate">{c.title}</td>
                  <td className="text-text-secondary">
                    {barangays.find((b) => b.id === c.barangayId)?.name}
                  </td>
                  <td className="tnum text-text-secondary">{c.dateFiled}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}