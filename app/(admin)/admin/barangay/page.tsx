import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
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
  ArrowRight,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { Marker } from "@/components/ui/page";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { ButtonLink } from "@/components/ui/button";
import { Stat, StatRow } from "@/components/admin/stat";
import { ProgressBar } from "@/components/admin/progress";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaints } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeComplaints } from "@/lib/scope";
import { isValidDateOnly, manilaToday } from "@/lib/manila-date";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Barangay Overview | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function BarangayOverviewPage() {
  // Whose records these are is answered once, from the session. This page used
  // to filter against one hard-coded barangay: a barangay administrator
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
  // Whole Manila days a record has sat without leaving the open half of the
  // life cycle — the number that turns "under review" from a state into a
  // deadline.
  const today = manilaToday();
  const DAY_MS = 86_400_000;
  const daysWaiting = (filed: string): number | null => {
    if (!isValidDateOnly(filed)) return null;
    return Math.max(0, Math.floor((Date.parse(today) - Date.parse(filed)) / DAY_MS));
  };
  const urgentOpen = local.filter((c) => c.priority === "Urgent" && c.status !== "Resolved").length;
  return (
    <div className="space-y-6">
      <PageHeader
        icon={<BrandGraphicIcon name="case-records" size={28} />}
        title="Barangay Overview"
        description={
          barangay ? (
            <LocalizedText
              message={
                local.length === 1
                  ? "Barangay {name} · {count} record to date"
                  : "Barangay {name} · {count} records to date"
              }
              values={{ name: barangay.name, count: local.length }}
            />
          ) : (
            <LocalizedText>No barangay is assigned to this account yet.</LocalizedText>
          )
        }
      >
        <RefreshRecords />
        <ButtonLink href="/admin/complaints/new" size="regular">
          <FilePlus2 size={16} aria-hidden="true" />
          <LocalizedText>Record Walk-in Complaint</LocalizedText>
        </ButtonLink>
      </PageHeader>

      <StatRow columns={5}>
        <Stat label="New Complaints" value={newComplaints.length} detail="Awaiting review" icon={Inbox} accent="blue" />
        <Stat label="Under Review" value={underReview.length} detail="Being validated" icon={ClipboardCheck} accent="gold" />
        <Stat label="Hearings Scheduled" value={scheduled.length} detail="Parties to be heard" icon={CalendarClock} accent="blue" />
        <Stat label="In Progress" value={inProgress.length} detail="Ongoing action" icon={Loader} accent="gold" />
        <Stat label="Resolved" value={resolved.length} detail="Resolved or closed" icon={CheckCircle2} accent="green" />
      </StatRow>

      {local.length > 0 && (
        /* The workload band: how much of the barangay's caseload is closed,
           what is still open, and the three places a barangay administrator
           goes next. */
        <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[14px] font-semibold text-text-primary">
                  <LocalizedText>Caseload progress</LocalizedText>
                </h2>
                <p className="mt-0.5 text-[12.5px] text-text-muted">
                  <LocalizedText>Every record filed in this barangay, to date.</LocalizedText>
                </p>
              </div>
              <p className="tnum text-[13px] text-text-secondary">
                <span className="font-semibold text-text-primary">{resolved.length}</span>
                {" "}<LocalizedText>of</LocalizedText>{" "}
                <span className="font-semibold text-text-primary">{local.length}</span>{" "}
                <LocalizedText>resolved</LocalizedText>
              </p>
            </div>
            <ProgressBar value={resolved.length} total={local.length} tone="green" label="Resolution rate" className="mt-3" />
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border-tint pt-3">
              <div>
                <dt className="text-[11.5px] font-medium text-text-muted"><LocalizedText>Awaiting first action</LocalizedText></dt>
                <dd className="tnum mt-0.5 text-[20px] font-semibold leading-none text-text-primary">{attention.length}</dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-medium text-text-muted"><LocalizedText>Hearings to hold</LocalizedText></dt>
                <dd className="tnum mt-0.5 text-[20px] font-semibold leading-none text-text-primary">{scheduled.length}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[11.5px] font-medium text-text-muted">
                  <AlertTriangle size={11} className="text-brand-red" aria-hidden="true" />
                  <LocalizedText>Urgent open</LocalizedText>
                </dt>
                <dd className="tnum mt-0.5 text-[20px] font-semibold leading-none text-brand-red">{urgentOpen}</dd>
              </div>
            </dl>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
            <h2 className="text-[14px] font-semibold text-text-primary">
              <LocalizedText>Quick actions</LocalizedText>
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-2">
              {[
                { href: "/admin/complaints/new", label: "Record walk-in", primary: true },
                { href: "/admin/complaints", label: "Full register" },
                { href: "/admin/analytics", label: "Open analytics" },
              ].map(({ href, label, primary }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className={`flex min-h-[64px] flex-col justify-center gap-1.5 rounded-md border px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                      primary
                        ? "border-accent-600 bg-accent-50 text-accent-800 hover:bg-accent-100"
                        : "border-border bg-surface text-text-secondary hover:border-accent-300 hover:text-accent-700"
                    }`}
                  >
                    {primary ? (
                      <FilePlus2 size={16} aria-hidden="true" />
                    ) : href === "/admin/complaints" ? (
                      <ClipboardCheck size={16} aria-hidden="true" />
                    ) : (
                      <BarChart3 size={16} aria-hidden="true" />
                    )}
                    <LocalizedText>{label}</LocalizedText>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Priority work area: actionable complaint records */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              <LocalizedText>Complaints requiring attention
            </LocalizedText></h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              <LocalizedText>Newly submitted, under review, and complaints waiting on a hearing
            </LocalizedText></p>
          </div>
          <Link
            href="/admin/complaints"
            className="touch-target-compact inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
          >
            <LocalizedText>View all records
          </LocalizedText></Link>
        </div>
        {attention.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <CheckCircle2 size={26} className="mx-auto text-brand-green" aria-hidden="true" />
            <p className="mt-3 text-[14px] font-medium text-text-primary">
              <LocalizedText>No complaints require attention
            </LocalizedText></p>
            <p className="mt-1 text-[13px] text-text-muted">
              <LocalizedText>Nothing in Barangay </LocalizedText>{barangayName} <LocalizedText>is waiting for a first action.
            </LocalizedText></p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th><LocalizedText>Tracking Number</LocalizedText></th>
                  <th><LocalizedText>Complaint Title</LocalizedText></th>
                  <th><LocalizedText>Category</LocalizedText></th>
                  <th><LocalizedText>Date Filed</LocalizedText></th>
                  <th><LocalizedText>Waiting</LocalizedText></th>
                  <th><LocalizedText>Status</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
                </tr>
              </thead>
              <tbody>
                {attention.map((c) => (
                  <tr key={c.id}>
                    <td className="tnum font-medium text-brand-blue">
                      <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                        {c.trackingNumber}
                      </Link>
                    </td>
                    <td className="max-w-[280px] truncate">{c.title}</td>
                    <td className="text-text-secondary">{c.category}</td>
                    <td className="tnum text-text-secondary">{c.dateFiled}</td>
                    <td>
                      {(() => {
                        const days = daysWaiting(c.dateFiled);
                        if (days === null) return <span className="text-text-muted">—</span>;
                        const tone =
                          days > 7
                            ? "bg-[var(--danger-50)] text-[var(--danger-700)]"
                            : days > 3
                              ? "bg-[var(--warning-50)] text-[var(--warning-700)]"
                              : "bg-[var(--gray-100)] text-text-secondary";
                        return (
                          <span className={`tnum inline-flex rounded-sm px-1.5 py-0.5 text-[12px] font-medium ${tone}`}>
                            {days === 0 ? (
                              <LocalizedText>Today</LocalizedText>
                            ) : (
                              <LocalizedText message="{days}d" values={{ days }} />
                            )}
                          </span>
                        );
                      })()}
                    </td>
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
        )}
      </section>

      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
        {/* Recent activity */}
        <section className="rounded-lg border border-border bg-surface">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-[15px] font-semibold text-text-primary">
              <LocalizedText>Recent complaint activity
            </LocalizedText></h2>
          </div>
          <ul className="divide-y divide-[var(--gray-100)]">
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
                      <Link href={`/admin/complaints/${entry.complaintId}`} className="tnum text-brand-blue hover:underline">
                        {entry.trackingNumber}
                      </Link>{" "}
                      <LocalizedText>· </LocalizedText>{entry.actor} <LocalizedText>(</LocalizedText>{entry.actorRole}<LocalizedText>)
                    </LocalizedText></p>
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
        <section className="rounded-lg border border-border bg-surface">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-[15px] font-semibold text-text-primary">
              <LocalizedText>Hearings called
            </LocalizedText></h2>
          </div>
          {hearings.length === 0 ? (
            <p className="px-5 py-8 text-[14px] leading-relaxed text-text-muted">
              <LocalizedText
                message="No hearing has been called in {barangay}. When a complaint needs both sides heard, set the stage to Hearing Scheduled and the date appears here."
                values={{ barangay: barangayName }}
              />
            </p>
          ) : (
            <ul className="divide-y divide-[var(--gray-100)]">
              {hearings.map((c) => (
                <li key={c.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/admin/complaints/${c.id}`}
                      className="tnum text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      {c.trackingNumber}
                    </Link>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-[14px] text-text-primary truncate">{c.title}</p>
                  <p className="mt-1 tnum text-[13px] text-text-secondary">
                    {c.hearingAt ?? <LocalizedText>Date not set</LocalizedText>}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-text-muted">
                    {c.hearingWhere ?? <LocalizedText>Barangay Hall</LocalizedText>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/*
        Charts are not the point of this page.

        The three chart panels that used to sit here pushed the register — the
        actual work: a new complaint to review, a hearing this week — below the
        fold on every screen. A barangay administrator opens the workspace to see
        what needs them today, not to read a donut. Descriptions of the same
        records live on the analytics page.
      */}
      {local.length > 0 && (
        <p className="flex flex-wrap items-center justify-between gap-2 border-y border-border-tint py-2 text-[14px] text-text-muted">
          <span><LocalizedText>Figures cover every record in this barangay.</LocalizedText></span>
          <Link
            href="/admin/analytics"
            className="inline-flex min-h-9 items-center gap-1.5 font-medium text-brand-blue hover:underline"
          >
            <LocalizedText>Open analytics
            </LocalizedText><ArrowRight size={14} aria-hidden="true" />
          </Link>
        </p>
      )}
    </div>
  );
}