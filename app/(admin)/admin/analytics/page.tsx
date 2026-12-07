import type { Metadata } from "next";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/ui/card";
import Link from "next/link";
import { EmptyTrayIllustration } from "@/components/graphics/illustrations";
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
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeBarangays, scopeComplaints } from "@/lib/scope";
import type { Complaint } from "@/lib/types";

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

function channelSummary(complaints: Complaint[]): string {
  if (!complaints.length) return "No complaints have been filed yet, so there is nothing to compare.";
  const online = complaints.filter((c) => c.channel === "Online").length;
  const walkIn = complaints.length - online;
  if (online === walkIn) return `Split evenly: ${online} filed online and ${walkIn} filed in person.`;
  const lead = online > walkIn ? "Online" : "Walk-in";
  const share = Math.round((Math.max(online, walkIn) / complaints.length) * 100);
  return `${lead} filing leads at ${share}% of ${complaints.length} records (${online} online, ${walkIn} walk-in).`;
}

function frequencySummary(rows: Array<{ month: string; online: number; walkIn: number }>): string {
  // The buckets always span the last six months, so an empty range is a real
  // answer: nobody has filed since the window opened.
  if (!rows.length) return "No complaints in this period.";
  const totals = rows.map((r) => ({ label: r.month, value: r.online + r.walkIn }));
  const peak = topEntry(totals);
  const total = totals.reduce((sum, r) => sum + r.value, 0);
  return peak
    ? `${total} complaints across the last ${rows.length} months; ${peak.label} is the busiest at ${peak.value}.`
    : `No complaints filed in the last ${rows.length} months.`;
}

function coverageSummary(barangays: { name: string }[], counts: Record<string, number>): string {
  const covered = barangays.filter((b) => (counts[b.name] ?? 0) > 0);
  if (barangays.length === 1) {
    const only = barangays[0];
    const n = counts[only.name] ?? 0;
    return n === 0
      ? `Barangay ${only.name} has no records yet.`
      : `Barangay ${only.name} holds ${n} ${n === 1 ? "record" : "records"}.`;
  }
  if (!covered.length) {
    return `None of the ${barangays.length} participating barangays has a record yet.`;
  }
  const top = topEntry(covered.map((b) => ({ label: b.name, value: counts[b.name] ?? 0 })));
  const quiet = barangays.length - covered.length;
  const verb = covered.length === 1 ? "has" : "have";
  return `${covered.length} of ${barangays.length} ${barangays.length === 1 ? "barangay" : "barangays"} ${verb} records${top ? `; ${top.label} has the most at ${top.value}` : ""}${quiet ? `, and ${quiet} ${quiet === 1 ? "has" : "have"} none` : ""}.`;
}

function categorySummary(rows: Array<{ category: string; count: number }>): string {
  const top = topEntry(rows.map((r) => ({ label: r.category, value: r.count })));
  return top
    ? `${top.label} is the most reported category with ${top.value} ${top.value === 1 ? "record" : "records"}.`
    : "No categories have been reported yet.";
}

function statusSummary(rows: Array<{ status: string; count: number }>): string {
  const present = rows.filter((r) => r.count > 0);
  if (!present.length) return "There are no complaints to break down by status.";
  const top = topEntry(present.map((r) => ({ label: r.status, value: r.count })));
  const total = present.reduce((sum, r) => sum + r.count, 0);
  return top
    ? `Of ${total} complaints, ${top.value} are ${top.label.toLowerCase()} — the largest group.`
    : "There are no complaints to break down by status.";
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Municipal records"
        title="Analytics"
        description={
          isMunicipal
            ? "Figures from the complaint records of every participating barangay."
            : `Figures from the complaint records of Barangay ${barangays[0]?.name ?? "—"} only.`
        }
      >
        <AnalyticsPeriodSelect complaints={complaints} />
      </PageHeader>

      {complaints.length === 0 && (
        <section className="border border-border bg-surface px-6 py-12 text-center">
          <EmptyTrayIllustration className="mx-auto w-full max-w-[190px]" />
          <h2 className="mt-5 font-heading text-[19px] font-semibold tracking-[-0.02em] text-text-primary">
            Nothing to analyse yet
          </h2>
          <p className="mx-auto mt-2 max-w-[52ch] text-[13.5px] leading-relaxed text-text-secondary">
            These figures are built from complaint records. Once the first one is
            filed — online by a resident, or encoded at the hall — every panel on
            this page fills in on its own.
          </p>
          <Link
            href="/admin/complaints/new"
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-sm bg-primary px-4 text-[13.5px] font-medium text-[var(--paper-25)] transition-colors hover:bg-primary-hover"
          >
            Encode a walk-in complaint
          </Link>
        </section>
      )}

      {complaints.length > 0 && (
      <>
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
            {/* A measured bar: each channel's share of the register, drawn as
                a single rule divided at the real proportion. */}
            <div className="flex h-2.5 overflow-hidden rounded-[1px]">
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
              <span className="num font-semibold text-text-primary">{complaints.length}</span>{" "}
              records in total.
            </p>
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
                    <td className="num text-right">{row.total}</td>
                    <td className="num text-right text-text-secondary">{row.pending}</td>
                    <td className="num text-right text-text-secondary">{row.inProgress}</td>
                    <td className="num text-right text-text-secondary">{row.resolved}</td>
                    <td className="num text-right text-text-secondary">{row.closed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartPanel>
      </div>

      <p className="border-t border-border pt-4 text-[12.5px] text-text-muted">
        Descriptive figures only, drawn from recorded complaints. No predictive or
        automated assessments are generated.
      </p>
      </>
      )}
    </div>
  );
}