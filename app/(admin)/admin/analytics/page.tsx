import type { Metadata } from "next";
import type { ReactNode } from "react";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/ui/card";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { ChartPanel, ChartLegend } from "@/components/charts/chart-card";
import {
  MonthlyFrequencyChart,
  CategoryBarChart,
  StatusDonut,
} from "@/components/charts/monthly-chart";
import { AnalyticsPeriodSelect } from "@/components/admin/analytics-period";
import { Stat, StatRow } from "@/components/admin/stat";
import { CoverageMap } from "@/components/graphics/coverage-map";
import {
  countByCategory,
  countByBarangay,
  monthlyFrequency,
} from "@/lib/dataset";
import { getBarangays, getComplaints } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeBarangays, scopeComplaints } from "@/lib/scope";
import type { Complaint } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Data Analytics | BaraAction",
};

const statusColors = STATUS_CHART_COLORS;

function buildChannelData(complaints: Complaint[]) {
  // Two channels, two blues — the report came in through a screen or through
  // the door, which is a difference of medium, not of urgency. The old pair
  // spent the warning amber on "Walk-in" and read as if walk-ins were a
  // problem. Steel is the quiet half of the blue family, made for exactly this.
  return [
    { label: "Online", value: complaints.filter((c) => c.channel === "Online").length, color: "var(--accent-600)" },
    { label: "Walk-in", value: complaints.filter((c) => c.channel === "Walk-in").length, color: "var(--steel-500)" },
  ];
}

/**
 * One sentence stating the conclusion of a panel, in plain language.
 *
 * The figures below each chart are readable, but a reader using a screen
 * reader never gets "most complaints are still open" from a set of numbers.
 * (ui-ux-pro-max `screen-reader-summary`, `no-color-only-encoding`.)
 */
function buildStatusData(complaints: Complaint[]) {
  return Object.entries(statusColors).map(([status, color]) => ({
    status: status === "Assigned" ? "Assigned (legacy)" : status,
    count: complaints.filter((c) => c.status === status).length,
    color,
  }));
}

function topEntry(rows: Array<{ label: string; value: number }>) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  return sorted[0] && sorted[0].value > 0 ? sorted[0] : null;
}

function channelSummary(complaints: Complaint[]): ReactNode {
  if (!complaints.length) {
    return <LocalizedText>No complaints have been filed yet, so there is nothing to compare.</LocalizedText>;
  }
  const online = complaints.filter((c) => c.channel === "Online").length;
  const walkIn = complaints.length - online;
  if (online === walkIn) {
    return (
      <LocalizedText
        message="Even split: {online} filed {onlineLabel} and {walkIn} filed {walkInLabel}."
        values={{ online, walkIn, onlineLabel: "Online", walkInLabel: "Walk-in" }}
        translateValueKeys={["onlineLabel", "walkInLabel"]}
      />
    );
  }
  const lead = online > walkIn ? "Online" : "Walk-in";
  const share = Math.round((Math.max(online, walkIn) / complaints.length) * 100);
  return (
    <LocalizedText
      message="{channel} filing leads at {share}% of {total} records ({online} {onlineLabel}, {walkIn} {walkInLabel})."
      values={{ channel: lead, share, total: complaints.length, online, walkIn, onlineLabel: "Online", walkInLabel: "Walk-in" }}
      translateValueKeys={["channel", "onlineLabel", "walkInLabel"]}
    />
  );
}

function frequencySummary(rows: Array<{ month: string; online: number; walkIn: number }>): ReactNode {
  // The buckets always span the last six months, so an empty range is a real
  // answer: nobody has filed since the window opened.
  if (!rows.length) return <LocalizedText>No complaints in this period.</LocalizedText>;
  const totals = rows.map((r) => ({ label: r.month, value: r.online + r.walkIn }));
  const peak = topEntry(totals);
  const total = totals.reduce((sum, r) => sum + r.value, 0);
  if (!peak) {
    return (
      <LocalizedText
        message="No complaints filed in the last {months} months."
        values={{ months: rows.length }}
      />
    );
  }
  const [month, year] = peak.label.split(" ");
  return (
    <LocalizedText
      message="{total} complaints across the last {months} months; {month} {year} is the busiest at {count}."
      values={{ total, months: rows.length, month, year, count: peak.value }}
      translateValueKeys={["month"]}
    />
  );
}

function coverageSummary(barangays: { name: string }[], counts: Record<string, number>): ReactNode {
  const covered = barangays.filter((b) => (counts[b.name] ?? 0) > 0);
  if (barangays.length === 1) {
    const only = barangays[0];
    const count = counts[only.name] ?? 0;
    return count === 0 ? (
      <LocalizedText
        message="Barangay {barangay} has no records yet."
        values={{ barangay: only.name }}
      />
    ) : (
      <LocalizedText
        message={count === 1 ? "Barangay {barangay} holds {count} record." : "Barangay {barangay} holds {count} records."}
        values={{ barangay: only.name, count }}
      />
    );
  }
  if (!covered.length) {
    return (
      <LocalizedText
        message="None of the {total} participating barangays has a record yet."
        values={{ total: barangays.length }}
      />
    );
  }
  const top = topEntry(covered.map((b) => ({ label: b.name, value: counts[b.name] ?? 0 })));
  const quiet = barangays.length - covered.length;
  return (
    <>
      <LocalizedText
        message="Records are available in {covered} of {total} participating barangays; the most are in {barangay}, with {count}."
        values={{
          covered: covered.length,
          total: barangays.length,
          barangay: top?.label ?? "",
          count: top?.value ?? 0,
        }}
      />
      {quiet === 1 && (
        <>
          {" "}
          <LocalizedText>No records are available in one other barangay.</LocalizedText>
        </>
      )}
      {quiet > 1 && (
        <>
          {" "}
          <LocalizedText
            message="No records are available in {count} other barangays."
            values={{ count: quiet }}
          />
        </>
      )}
    </>
  );
}

function categorySummary(rows: Array<{ category: string; count: number }>): ReactNode {
  const top = topEntry(rows.map((r) => ({ label: r.category, value: r.count })));
  if (!top) return <LocalizedText>No categories have been reported yet.</LocalizedText>;
  return (
    <LocalizedText
      message={top.value === 1
        ? "{category} is the most reported category, with {count} complaint."
        : "{category} is the most reported category, with {count} complaints."}
      values={{ category: top.label, count: top.value }}
    />
  );
}

function statusSummary(rows: Array<{ status: string; count: number }>): ReactNode {
  const present = rows.filter((r) => r.count > 0);
  if (!present.length) {
    return <LocalizedText>There are no complaints to break down by status.</LocalizedText>;
  }
  const top = topEntry(present.map((r) => ({ label: r.status, value: r.count })));
  const total = present.reduce((sum, r) => sum + r.count, 0);
  return top ? (
    <LocalizedText
      message="{count} of {total} complaints have the status {status}, the largest group."
      values={{ count: top.value, total, status: top.label }}
      translateValueKeys={["status"]}
    />
  ) : (
    <LocalizedText>There are no complaints to break down by status.</LocalizedText>
  );
}

export default async function AnalyticsPage() {
  // The figures are scoped before anything is counted. This page used to chart
  // every barangay in the municipality for a barangay administrator — the
  // coverage grid, the barangay table and the totals all leaked the other
  // eleven barangays. One scope, applied first, so every panel agrees.
  const session = await getSession();
  const scope = scopeFor(session);
  const [allComplaints, allBarangays] = await Promise.all([
    getComplaints(scope.kind === "barangay" ? { barangayId: scope.barangayId ?? "" } : {}),
    getBarangays(),
  ]);
  const complaints = scopeComplaints(scope, allComplaints);
  const barangays = scopeBarangays(scope, allBarangays);
  const isMunicipal = scope.kind === "municipal";
  const channelData = buildChannelData(complaints);
  const statusData = buildStatusData(complaints);
  const barangayRows = countByBarangay(complaints, barangays);
  const categoryData = countByCategory(complaints);
  const frequency = monthlyFrequency(complaints);
  const channelText = channelSummary(complaints);
  const frequencyText = frequencySummary(frequency);
  const coverageText = coverageSummary(barangays, Object.fromEntries(barangayRows.map((r) => [r.barangay, r.total])));
  const categoryText = categorySummary(categoryData);
  const statusText = statusSummary(statusData);

  // Headline figures: the three or four numbers the charts exist to explain.
  // They sit above the panels so a reader gets the conclusion first, then the
  // shape behind it.
  const resolvedCount = complaints.filter((c) => ["Resolved", "Closed"].includes(c.status)).length;
  const openCount = complaints.filter((c) =>
    ["Submitted", "Under Review", "In Progress", "Assigned", "Hearing Scheduled", "Reopened"].includes(c.status)
  ).length;
  const urgentOpen = complaints.filter((c) => c.priority === "Urgent" && c.status !== "Resolved").length;
  const resolutionRate = complaints.length > 0 ? Math.round((resolvedCount / complaints.length) * 100) : 0;
  const busiest = [...frequency]
    .map((m) => ({ month: m.month, total: m.online + m.walkIn }))
    .sort((a, b) => b.total - a.total)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data analytics"
        description={
          isMunicipal ? (
            <LocalizedText>Figures from the complaint records of every participating barangay.</LocalizedText>
          ) : (
            <LocalizedText
              message="Figures from the complaint records of Barangay {barangay} only."
              values={{ barangay: barangays[0]?.name ?? "—" }}
            />
          )
        }
      >
        <AnalyticsPeriodSelect complaints={complaints} />
      </PageHeader>

      {complaints.length === 0 && (
        <EmptyState
          illustration="reports"
          title={<LocalizedText>Nothing to analyse yet</LocalizedText>}
          action={
            <Link
              href="/admin/complaints/new"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 text-[13.5px] font-medium text-white hover:bg-primary-hover"
            >
              <LocalizedText>Encode a walk-in complaint</LocalizedText>
            </Link>
          }
        >
          <LocalizedText>These figures are built from complaint records. Once the first one is filed — online by a resident, or encoded at the hall — every panel on this page fills in on its own.</LocalizedText>
        </EmptyState>
      )}

      {complaints.length > 0 && (
      <>
      <StatRow columns={6}>
        <Stat label="Total records" value={complaints.length} detail="Current scope" accent="blue" />
        <Stat label="Still open" value={openCount} detail="Awaiting resolution" accent="gold" />
        <Stat label="Resolved" value={resolvedCount} detail="Closed or resolved" accent="green" />
        <Stat label="Resolution rate" value={`${resolutionRate}%`} detail="Share of all records" accent="green" />
        <Stat label="Urgent open" value={urgentOpen} detail="Priority flag active" accent="red" />
        <Stat label="Busiest month" value={busiest?.month ?? "—"} detail={busiest ? `${busiest.total} filed` : undefined} accent="navy" />
      </StatRow>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description="Complaints received per month by submission channel"
          summary={frequencyText}
        >
          <MonthlyFrequencyChart data={frequency} />
        </ChartPanel>
        <ChartPanel title="Submission channel" description="Online versus walk-in complaints" summary={channelText}>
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
              <LocalizedText>records in total.
            </LocalizedText></p>
          </div>
        </ChartPanel>
      </div>

      <div className={isMunicipal ? "grid xl:grid-cols-2 gap-6" : "grid gap-6"}>
        {/* A coverage grid exists to compare barangays. One barangay in scope
            leaves a single tinted cell beside a chart, which reads as a broken
            panel — the page states whose records these are instead. */}
        {isMunicipal && (
          <ChartPanel title="Coverage by barangay" description="Every participating barangay at once" summary={coverageText}>
            <CoverageMap
              barangays={barangays.map((b) => ({ id: b.id, name: b.name, district: b.district }))}
              counts={Object.fromEntries(barangayRows.map((r) => [r.barangay, r.total]))}
            />
          </ChartPanel>
        )}
        <ChartPanel title="Complaints by category" description="Volume across complaint categories" summary={categoryText}>
          <CategoryBarChart data={categoryData} />
        </ChartPanel>
      </div>

      <div className="grid xl:grid-cols-[1fr_1.5fr] gap-6">
        <ChartPanel title="Status distribution" description="Current status of all complaints" summary={statusText}>
          <StatusDonut data={statusData.filter((s) => s.count > 0)} />
        </ChartPanel>

        {/* Accessible tabular alternative */}
        <ChartPanel
          title="Tabular summary"
          description={isMunicipal ? "Exact values by barangay and status" : "Exact values by status"}
          summary={
            isMunicipal
              ? `The same figures as above, in tables: ${barangayRows.length} barangays by status. Use this when a screen reader or a printed copy needs the exact numbers.`
              : `The same figures as above, in a table: the totals for Barangay ${barangays[0]?.name ?? "—"} by status. Use this when a screen reader or a printed copy needs the exact numbers.`
          }
        >
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Analytics data table">
            <table className="data-table">
              <thead>
                <tr>
                  <th><LocalizedText>Barangay</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Total</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Pending</LocalizedText></th>
                  <th className="text-right"><LocalizedText>In Progress</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Resolved</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Closed</LocalizedText></th>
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
        <LocalizedText>Descriptive figures only, drawn from recorded complaints. No predictive or
        automated assessments are generated.
      </LocalizedText></p>
      </>
      )}
    </div>
  );
}