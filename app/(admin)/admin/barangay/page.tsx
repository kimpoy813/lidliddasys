import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import Link from "next/link";
import {
  FilePlus2,
  Inbox,
  ClipboardCheck,
  CalendarClock,
  Loader,
  CheckCircle2,
  Eye,
  Printer,
} from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Marker } from "@/components/ui/page";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { Button } from "@/components/ui/button";
import { Stat, StatRow } from "@/components/admin/stat";
import { ChartPanel } from "@/components/charts/chart-card";
import { MonthlyFrequencyChart, CategoryBarChart, StatusDonut } from "@/components/charts/monthly-chart";
import { StatusBadge } from "@/components/ui/status-badge";
import { monthlyFrequency, countByCategory } from "@/lib/dataset";
import { getBarangays, getComplaints } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeComplaints } from "@/lib/scope";

export const metadata: Metadata = {
  title: "Barangay Overview | BaraAction",
};

const statusColors = STATUS_CHART_COLORS;

export const dynamic = "force-dynamic";

export default async function BarangayOverviewPage() {
  // Whose records these are is answered once, from the session. This page used
  // to filter against a hard-coded `brgy-poblacion`: a barangay administrator
  // at Labut opened their own overview and read Poblacion's totals, so the
  // register below it (correctly scoped) and this page disagreed.
  const session = await getSession();
  const scope = scopeFor(session);
  const [allComplaints, barangays] = await Promise.all([
    getComplaints(scope.kind === "barangay" ? { barangayId: scope.barangayId ?? "", strict: true } : { strict: true }),
    getBarangays(),
  ]);
  const local = scopeComplaints(scope, allComplaints);
  const barangay = scope.barangayId
    ? barangays.find((b) => b.id === scope.barangayId)
    : undefined;
  const barangayName = barangay?.name ?? "your barangay";
  const newComplaints = local.filter((c) => c.status === "Submitted");
  const underReview = local.filter((c) => c.status === "Under Review");
  // Hearings are counted from the hearing fields, not from a status: a
  // complaint awaiting a hearing is still "In Progress" in the four-stage model.
  const scheduled = local.filter((c) => Boolean(c.hearingAt));
  const inProgress = local.filter((c) => c.status === "In Progress");
  const resolved = local.filter((c) => c.status === "Resolved");
  const hearings = local
    .filter((c) => Boolean(c.hearingAt))
    .sort((a, b) => (a.hearingAt ?? "").localeCompare(b.hearingAt ?? ""))
    .slice(0, 4);
  const attention = local.filter((c) =>
    ["Submitted", "Under Review", "Reopened", "Assigned", "Hearing Scheduled"].includes(
      c.status
    )
  );
  const statusData = Object.entries(statusColors).map(([status, color]) => ({
    status: status === "Assigned" ? "Assigned (legacy)" : status,
    color,
    count: local.filter((c) => c.status === status).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Barangay Overview"
        description={
          barangay
            ? `Barangay ${barangay.name} · ${local.length} ${
                local.length === 1 ? "record" : "records"
              } to date`
            : "No barangay is assigned to this account yet."
        }
      >
        <RefreshRecords />
        <Link href="/admin/complaints/new">
          <Button>
            <FilePlus2 size={16} aria-hidden="true" />
            Record Walk-in Complaint
          </Button>
        </Link>
      </PageHeader>

      <StatRow columns={5}>
        <Stat label="New Complaints" value={newComplaints.length} detail="Awaiting review" icon={Inbox} accent="blue" />
        <Stat label="Under Review" value={underReview.length} detail="Being validated" icon={ClipboardCheck} accent="gold" />
        <Stat label="Hearings Scheduled" value={scheduled.length} detail="Parties to be heard" icon={CalendarClock} accent="blue" />
        <Stat label="In Progress" value={inProgress.length} detail="Ongoing action" icon={Loader} accent="gold" />
        <Stat label="Resolved" value={resolved.length} detail="Resolved or closed" icon={CheckCircle2} accent="green" />
      </StatRow>

      {/* Priority work area: actionable complaint records */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              Complaints requiring attention
            </h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              Newly submitted, under review, and complaints waiting on a hearing
            </p>
          </div>
          <Link
            href="/admin/complaints"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
          >
            View all records
          </Link>
        </div>
        {attention.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <CheckCircle2 size={26} className="mx-auto text-brand-green" aria-hidden="true" />
            <p className="mt-3 text-[14px] font-medium text-text-primary">
              No complaints require attention
            </p>
            <p className="mt-1 text-[13px] text-text-muted">
              Nothing in Barangay {barangayName} is waiting for a first action.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tracking Number</th>
                  <th>Complaint Title</th>
                  <th>Category</th>
                  <th>Date Filed</th>
                  <th>Last Updated</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {attention.map((c) => (
                  <tr key={c.id}>
                    <td className="tnum font-medium text-brand-blue">
                      <Link href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`} className="hover:underline">
                        {c.trackingNumber}
                      </Link>
                    </td>
                    <td className="max-w-[280px] truncate">{c.title}</td>
                    <td className="text-text-secondary">{c.category}</td>
                    <td className="tnum text-text-secondary">{c.dateFiled}</td>
                    <td className="tnum text-text-secondary">{c.updatedAt}</td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="text-right">
                      <RowActions>
                        <RowActionLink
                          href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`}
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
        )}
      </section>

      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
        {/* Recent activity */}
        <section className="rounded-lg border border-border bg-surface shadow-xs">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Recent complaint activity
            </h2>
          </div>
          <ul className="divide-y divide-[#F2F4F7]">
            {local
              .flatMap((c) =>
                c.timeline.map((t) => ({ ...t, trackingNumber: c.trackingNumber, complaintId: c.id }))
              )
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 6)
              .map((entry, i) => (
                <li key={`${entry.id}-${i}`} className="px-5 py-3.5 flex gap-3.5">
                  <Marker>
                    <span className="h-2 w-2 rounded-full bg-brand-blue" aria-hidden="true" />
                  </Marker>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="text-[14px] font-medium text-text-primary">
                        {entry.title}
                      </p>
                      <span className="tnum text-[12.5px] text-text-muted">
                        {entry.date}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-text-secondary">
                      {entry.description}
                    </p>
                    <p className="mt-1 text-[12.5px] text-text-muted">
                      <Link href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${entry.complaintId}`)}`} className="tnum text-brand-blue hover:underline">
                        {entry.trackingNumber}
                      </Link>{" "}
                      · {entry.actor} ({entry.actorRole})
                    </p>
                  </div>
                </li>
              ))}
          </ul>
        </section>

        {/*
          Hearings, in place of a "recent assignments" list. Assignment needed a
          personnel directory that was never populated, so the panel was always
          empty; a hearing is the one stage where the barangay is waiting on
          other people, and its date is the fact the hall is asked about.
        */}
        <section className="rounded-lg border border-border bg-surface shadow-xs">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Hearings called
            </h2>
          </div>
          {hearings.length === 0 ? (
            <p className="px-5 py-8 text-[14px] leading-relaxed text-text-muted">
              No hearing has been called in {barangayName}. When a complaint needs
              both sides heard, set the stage to Hearing Scheduled and the date
              appears here.
            </p>
          ) : (
            <ul className="divide-y divide-[#F2F4F7]">
              {hearings.map((c) => (
                <li key={c.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`}
                      className="tnum text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      {c.trackingNumber}
                    </Link>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-[14px] text-text-primary truncate">{c.title}</p>
                  <p className="mt-1 tnum text-[13px] text-text-secondary">
                    {c.hearingAt ?? "Date not set"}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-text-muted">
                    {c.hearingWhere ?? "Barangay Hall"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <ChartPanel
          title="Monthly complaint frequency"
          description={`Complaints received in Barangay ${barangayName}`}
          summary={
            local.length
              ? `${local.length} ${local.length === 1 ? "record spans" : "records span"} the last six months for this barangay.`
              : "No complaints have been filed in this barangay in the last six months."
          }
        >
          <MonthlyFrequencyChart data={monthlyFrequency(local)} />
        </ChartPanel>
        <ChartPanel
          title="Complaint status distribution"
          description="Current records in this barangay"
          summary={
            local.length
              ? `Of ${local.length} records, ${statusData
                  .filter((s) => s.count > 0)
                  .sort((a, b) => b.count - a.count)
                  .map((s) => `${s.count} ${s.status.toLowerCase()}`)
                  .join(", ")}.`
              : "There are no records to break down by status yet."
          }
        >
          <StatusDonut data={statusData.filter((s) => s.count > 0)} />
        </ChartPanel>
      </div>

      <ChartPanel
        title="Category distribution"
        description="Reported complaints by category"
        summary={
          local.length
            ? (() => {
                const top = countByCategory(local)[0];
                return top
                  ? `${top.category} leads this barangay with ${top.count} ${top.count === 1 ? "record" : "records"}.`
                  : "No categories have been reported yet.";
              })()
            : "No categories have been reported in this barangay yet."
        }
      >
        <CategoryBarChart data={countByCategory(local)} />
      </ChartPanel>
    </div>
  );
}