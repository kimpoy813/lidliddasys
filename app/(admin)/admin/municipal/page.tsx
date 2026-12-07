import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import Link from "next/link";
import {
  Building2,
  FileText,
  Clock3,
  Loader,
  CheckCircle2,
  Archive,
  Download,
  FolderOpen,
  FilePlus2,
  Eye,
  Printer,
} from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stat, StatRow } from "@/components/admin/stat";
import { ChartPanel } from "@/components/charts/chart-card";
import {
  MonthlyFrequencyChart,
  CategoryBarChart,
  BarangayBarChart,
  StatusDonut,
  AgeingChart,
} from "@/components/charts/monthly-chart";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  countByCategory,
  countByBarangay,
  monthlyFrequency,
} from "@/lib/dataset";
import { getBarangays, getComplaints, getUsers } from "@/lib/repository";
import { FirstRunPanel } from "@/components/admin/first-run-panel";
import { OverviewFilters } from "@/components/admin/overview-filters";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";

export const metadata: Metadata = {
  title: "Municipal Overview | BaraAction",
};

const statusColors = STATUS_CHART_COLORS;

export const dynamic = "force-dynamic";

/** Days back from today, or null for "all time". */
function rangeStart(range: string): Date | null {
  if (range === "all") return null;
  const days = Number(range);
  const span = Number.isFinite(days) && days > 0 ? days : 90;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - span);
  return start;
}

export default async function MunicipalOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; barangay?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");
  const params = await searchParams;
  const range = params.range === "all" ? "all" : params.range ?? "90";
  const barangayFilter = params.barangay ?? "all";

  const [allComplaints, barangays, users] = await Promise.all([
    getComplaints(),
    getBarangays(),
    getUsers(),
  ]);

  // One filter pass, then every figure below is derived from the result. The
  // header controls and the numbers can therefore never disagree.
  const start = rangeStart(range);
  const complaints = allComplaints.filter((c) => {
    if (barangayFilter !== "all" && c.barangayId !== barangayFilter) return false;
    if (!start) return true;
    const filed = new Date(c.dateFiled);
    return !Number.isNaN(filed.getTime()) && filed >= start;
  });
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
  // A brand-new deployment has nothing to chart. Showing six zeroes over two
  // blank tables reads as a broken page, so the empty case gets a checklist
  // instead and the analytics return on the first real record.
  const isEmptyRegister = allComplaints.length === 0;
  const staffCount = users.filter((u) => u.role !== "resident").length;
  // Ageing: how long the still-open records have been open. One bucket per
  // record, so the bars sum to the open count rather than double-counting.
  const OPEN_STATUSES = [
    "Submitted",
    "Under Review",
    "Reopened",
    "Assigned",
    "Hearing Scheduled",
    "In Progress",
  ];
  const today = new Date();
  const ageing = [
    { bucket: "0–7 days", count: 0 },
    { bucket: "8–30 days", count: 0 },
    { bucket: "31–90 days", count: 0 },
    { bucket: "Over 90 days", count: 0 },
  ];
  for (const c of complaints) {
    if (!OPEN_STATUSES.includes(c.status)) continue;
    const filed = new Date(c.dateFiled);
    if (Number.isNaN(filed.getTime())) continue;
    const days = Math.floor((today.getTime() - filed.getTime()) / 86_400_000);
    const i = days <= 7 ? 0 : days <= 30 ? 1 : days <= 90 ? 2 : 3;
    ageing[i].count += 1;
  }
  const openCount = ageing.reduce((sum, b) => sum + b.count, 0);
  const oldest = ageing[3].count;
  const ageingSummary =
    openCount === 0
      ? "No open records, so there is no backlog to age."
      : oldest === 0
        ? `All ${openCount} open records are under 90 days old.`
        : `${oldest} of ${openCount} open records have been open more than 90 days.`;

  const statusData = Object.entries(statusColors).map(([status, color]) => ({
    status: status === "Assigned" ? "Assigned (legacy)" : status,
    color,
    count: complaints.filter((c) => c.status === status).length,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Municipal Overview"
        description="Monitor complaint handling activities across participating barangays."
      >
        <OverviewFilters
          barangays={barangays.map((b) => ({ id: b.id, name: b.name }))}
          range={range}
          barangay={barangayFilter}
        />
        <Link href="/admin/reports">
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Export Report
          </Button>
        </Link>
      </PageHeader>

      {isEmptyRegister && (
        <FirstRunPanel hasBarangays={barangays.length > 0} staffCount={staffCount} />
      )}

      {/* A filter that matches nothing is not an empty register: say so, and
          offer the way out, instead of showing six zeroes and blank charts. */}
      {!isEmptyRegister && complaints.length === 0 && (
        <section className="border border-border bg-tint-25 px-5 py-10 text-center">
          <p className="text-[14px] font-semibold text-text-primary">
            Nothing filed in this view
          </p>
          <p className="mx-auto mt-1 max-w-[52ch] text-[13.5px] leading-relaxed text-text-secondary">
            No complaint matches the current date range and barangay. The
            register itself is not empty.
          </p>
          <Link
            href="/admin/municipal?range=all"
            className="mt-2.5 inline-flex text-[13.5px] font-medium text-accent-700 hover:underline"
          >
            Clear the filters
          </Link>
        </section>
      )}

      {complaints.length > 0 && (
      <div className="space-y-6">
      <StatRow>
        <Stat label="Participating Barangays" value={barangays.length} detail="All active" icon={Building2} accent="navy" />
        <Stat label="Total Complaints" value={total} detail="Current period" icon={FileText} accent="blue" />
        <Stat label="Pending Complaints" value={pending} detail="Submitted, review, reopened" icon={Clock3} accent="gold" />
        <Stat label="In Progress" value={inProgress} detail="Ongoing and legacy records" icon={Loader} accent="blue" />
        <Stat label="Resolved Complaints" value={resolved} detail="Awaiting confirmation" icon={CheckCircle2} accent="green" />
        <Stat label="Closed Complaints" value={closed} detail="Completed records" icon={Archive} accent="navy" />
      </StatRow>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description="Complaints received by submission channel"
          summary={`${complaints.length} records across the months shown; the two series are online filings and walk-in records.`}
        >
          <MonthlyFrequencyChart data={monthlyFrequency(complaints)} />
        </ChartPanel>

        <ChartPanel
          title="Complaint status distribution"
          description="Current status of all recorded complaints"
          summary={`${openCount} of ${complaints.length} records are still open; ${resolved} are resolved and ${closed} are closed.`}
        >
          <StatusDonut data={statusData.filter((s) => s.count > 0)} />
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <ChartPanel
          title="Backlog ageing"
          description="How long open records have been open"
          summary={ageingSummary}
        >
          <AgeingChart data={ageing} />
        </ChartPanel>
        <ChartPanel
          title="Complaint distribution by barangay"
          description="Total complaints per participating barangay"
          summary={`${barangayRows.length} barangays have records on file; the tallest bar is the one handling the most.`}
        >
          <BarangayBarChart data={barangayRows.map((r) => ({ barangay: r.barangay, total: r.total }))} />
        </ChartPanel>
      </div>

      <ChartPanel
        title="Most frequently reported categories"
        description="Complaint volume by category"
        summary={
          categoryData.length > 0
            ? `${categoryData[0].category} is the most reported subject, with ${categoryData[0].count} of ${complaints.length} records.`
            : "No categories to compare yet."
        }
      >
        <CategoryBarChart data={categoryData} />
      </ChartPanel>
      </div>
      )}


      {/* Barangay monitoring table: central element */}
      <section className="overflow-hidden border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-tint-25 px-4 py-3">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-text-primary">
              Barangay monitoring
            </h2>
            <p className="mt-0.5 text-[12px] text-text-muted">
              Complaint handling summary by participating barangay
            </p>
          </div>
          <Link
            href="/admin/barangays"
            className="inline-flex items-center gap-1 text-[13.5px] font-medium text-accent-700 hover:underline"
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
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="settle-group">
              {barangayRows.map((row) => (
                <tr key={row.barangay}>
                  <td className="font-medium">{row.barangay}</td>
                  <td className="num text-right">{row.total}</td>
                  <td className="num text-right text-text-secondary">{row.pending}</td>
                  <td className="num text-right text-text-secondary">{row.inProgress}</td>
                  <td className="num text-right text-text-secondary">{row.resolved}</td>
                  <td className="num text-right text-text-secondary">{row.closed}</td>
                  <td className="num text-text-secondary">{row.latest}</td>
                  <td className="text-right">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints?barangay=${row.barangayId}`}
                        label={`View complaint records for ${row.barangay}`}
                        icon={FolderOpen}
                        tone="primary"
                      />
                      <RowActionLink
                        href={`/admin/complaints/new?barangay=${row.barangayId}`}
                        label={`Encode a walk-in complaint for ${row.barangay}`}
                        icon={FilePlus2}
                      />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-tint-25 px-4 py-3">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-text-primary">
            Recent complaint records
          </h2>
          <Link
            href="/admin/complaints"
            className="text-[12.5px] font-semibold text-accent-700 hover:underline"
          >
            Open the register
          </Link>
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
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="settle-group">
              {complaints.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center">
                    <p className="text-[13.5px] font-medium text-text-secondary">
                      No complaint records yet
                    </p>
                    <p className="mx-auto mt-1 max-w-[46ch] text-[12.5px] leading-relaxed text-text-muted">
                      Records appear here in the order they are filed — online by
                      residents, or encoded at the hall.
                    </p>
                    <Link
                      href="/admin/complaints/new"
                      className="group mt-2.5 inline-flex items-center gap-1 text-[13.5px] font-medium text-accent-700 hover:underline"
                    >
                      Encode the first filing
                      <span className="nudge-arrow" aria-hidden="true">→</span>
                    </Link>
                  </td>
                </tr>
              )}
              {complaints.slice(0, 6).map((c) => (
                <tr key={c.id}>
                  <td className="ref font-medium text-accent-700">
                    <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                      {c.trackingNumber}
                    </Link>
                  </td>
                  <td className="max-w-[320px] truncate">{c.title}</td>
                  <td className="text-text-secondary">
                    {barangays.find((b) => b.id === c.barangayId)?.name}
                  </td>
                  <td className="num text-text-secondary">{c.dateFiled}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="text-right">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints/${c.id}`}
                        label={`Open ${c.trackingNumber}`}
                        icon={Eye}
                        tone="primary"
                      />
                      <RowActionLink
                        href={`/print/complaint?id=${c.id}`}
                        label={`Print ${c.trackingNumber}`}
                        icon={Printer}
                        download
                      />
                    </RowActions>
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