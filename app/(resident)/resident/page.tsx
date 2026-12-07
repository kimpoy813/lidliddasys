import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import Link from "next/link";
import { FilePlus2, ArrowRight, AlertCircle, Eye, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyTrayIllustration } from "@/components/graphics/illustrations";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaints, getResidentComplaintIds } from "@/lib/repository";
import { barangayLabel, residentComplaints } from "@/lib/dataset";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "My Complaints | BaraAction",
};

export const dynamic = "force-dynamic";

const openStatuses = ["Submitted", "Under Review", "Assigned", "Hearing Scheduled", "In Progress", "Reopened"];

export default async function ResidentDashboardPage() {
  const resident = await getSession();
  const [complaints, barangays] = await Promise.all([
    getComplaints({ residentUserId: resident?.userId ?? "", strict: true }),
    getBarangays(),
  ]);

  // Only records linked to this account, never records matched by name.
  const ownedIds = await getResidentComplaintIds(resident?.userId ?? "");
  const myComplaints = residentComplaints(complaints, ownedIds);

  const open = myComplaints.filter((c) => openStatuses.includes(c.status));
  const inProgress = myComplaints.filter((c) =>
    ["Assigned", "In Progress", "Under Review"].includes(c.status)
  ).length;
  const resolved = myComplaints.filter((c) =>
    ["Resolved", "Closed"].includes(c.status)
  ).length;

  const needsYou = myComplaints.filter((c) => c.status === "Resolved");

  return (
    <div className="space-y-7 rise">
      <div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-mark">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              Resident portal
            </p>
            <h1 className="mt-2 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-text-primary">
              My complaints
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
              Follow the progress of each complaint and see what the barangay has
              done so far.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <RefreshRecords />
            <Link href="/resident/file">
              <Button size="md">
                <FilePlus2 size={15} strokeWidth={1.75} aria-hidden="true" />
                File a complaint
              </Button>
            </Link>
          </div>
        </div>
        <div className="double-rule mt-5" aria-hidden="true" />
      </div>

      {/* Action prompt: only shown when the resident actually has to do something */}
      {needsYou.length > 0 && (
        <section className="rounded-sm border border-[var(--warning-200)] bg-warning-50 px-3.5 py-3">
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 shrink-0 items-center text-[var(--warning-600)]">
              <AlertCircle size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[13.5px] font-semibold text-[var(--warning-700)]">
                {needsYou.length === 1
                  ? "One complaint needs your confirmation"
                  : `${needsYou.length} complaints need your confirmation`}
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-[var(--warning-700)]">
                The barangay marked{" "}
                {needsYou.length === 1 ? "a complaint" : "these complaints"} as
                resolved. Confirm the fix, or reopen it if the problem is still
                there.
              </p>
              <ul className="mt-2 space-y-1">
                {needsYou.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/resident/complaints/${c.id}`}
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--warning-700)] hover:underline"
                    >
                      {c.trackingNumber}: {c.title}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Metrics */}
      <dl className="docket grid-cols-2 rounded-sm sm:grid-cols-4">
        <div>
          <dt className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
            total filed
          </dt>
          <dd className="docket-figure mt-2 text-[26px]">
            {myComplaints.length}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
            still open
          </dt>
          <dd className="docket-figure mt-2 text-[26px]">
            {open.length}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
            in progress
          </dt>
          <dd className="docket-figure mt-2 text-[26px]">
            {inProgress}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
            resolved
          </dt>
          <dd className="docket-figure mt-2 text-[26px] text-[var(--success-600)]">
            {resolved}
          </dd>
        </div>
      </dl>

      {/* Completion is the one number a resident actually cares about, so it
          gets a bar rather than a fourth figure to read. Width is the real
          ratio; an empty register shows an honest empty track. */}
      {myComplaints.length > 0 && (
        <div className="rounded-sm border border-border-tint bg-surface px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
              closed out
            </p>
            <p className="tnum text-[12px] font-medium text-text-secondary">
              {resolved} of {myComplaints.length}
            </p>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden bg-tint-100"
            role="img"
            aria-label={`${resolved} of ${myComplaints.length} complaints resolved`}
          >
            <span
              className="block h-full bg-[var(--success-600)] transition-[width] duration-700 ease-out"
              style={{ width: `${Math.round((resolved / myComplaints.length) * 100)}%` }}
            />
          </div>
        </div>
      )}

      <section aria-labelledby="resident-records">
        <div className="flex items-end justify-between gap-4 border-b border-border-strong pb-2.5">
          <h2
            id="resident-records"
            className="text-[17px] font-semibold tracking-[-0.01em] text-text-primary"
          >
            Complaint records
          </h2>
          <span className="num text-[12px] text-text-muted">
            {myComplaints.length} record{myComplaints.length === 1 ? "" : "s"}
          </span>
        </div>

        {myComplaints.length === 0 ? (
          <div className="rounded-sm border border-border-tint bg-tint-25 px-6 py-14 text-center">
            <EmptyTrayIllustration className="mx-auto w-full max-w-[170px]" />
            <p className="mt-3 text-[15px] font-semibold text-text-primary">
              No complaints filed yet
            </p>
            <p className="on-tint-muted mx-auto mt-1 max-w-sm text-[14px] leading-relaxed">
              A filed complaint appears here with its status and full history.
            </p>
            <Link href="/resident/file" className="mt-5 inline-block">
              <Button>File your first complaint</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-sm border border-border bg-surface xl:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking number</th>
                    <th>Complaint</th>
                    <th>Filed</th>
                    <th>Status</th>
                    <th>Latest update</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myComplaints.map((c) => {
                    const latest = c.timeline[c.timeline.length - 1];
                    return (
                      <tr key={c.id}>
                        <td className="ref whitespace-nowrap font-semibold text-accent-700">
                          <Link
                            href={`/resident/complaints/${c.id}`}
                            className="hover:underline"
                          >
                            {c.trackingNumber}
                          </Link>
                        </td>
                        <td className="max-w-[300px]">
                          <Link
                            href={`/resident/complaints/${c.id}`}
                            className="block truncate font-medium text-text-primary hover:underline"
                            title={c.title}
                          >
                            {c.title}
                          </Link>
                          <span className="text-[13.5px] text-text-muted">
                            {barangayLabel(barangays, c.barangayId)} · {c.category}
                          </span>
                        </td>
                        <td className="num whitespace-nowrap text-[12.5px] text-text-secondary">
                          {c.dateFiled}
                        </td>
                        <td>
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="max-w-[260px]">
                          <span className="block truncate text-text-secondary">
                            {latest?.title ?? "No updates yet"}
                          </span>
                          <span className="num text-[12px] text-text-muted">
                            {c.updatedAt}
                          </span>
                        </td>
                        <td className="text-right">
                          <RowActions>
                            <RowActionLink
                              href={`/resident/complaints/${c.id}`}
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
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="overflow-hidden rounded-sm border border-border bg-surface xl:hidden">
              {myComplaints.map((c) => {
                const latest = c.timeline[c.timeline.length - 1];
                return (
                  <li key={c.id} className="px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="ref min-w-0 break-all text-[13px] font-semibold text-accent-700">
                        {c.trackingNumber}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="mt-1.5 text-[14px] font-semibold leading-snug text-text-primary">
                      {c.title}
                    </h3>
                    <p className="mt-1 text-[12.5px] text-text-secondary">
                      {barangayLabel(barangays, c.barangayId)} · Filed {c.dateFiled}
                    </p>
                    <p className="mt-2 text-[14px] text-text-secondary">
                      {latest?.title ?? "No updates yet"}
                    </p>
                    <Link
                      href={`/resident/complaints/${c.id}`}
                      className="mt-3 inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-accent-700 hover:underline"
                    >
                      View details
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section className="border border-border bg-tint-25 px-4 py-4">
        <h2 className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
          Need assistance
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-text-secondary">
          Older or walk-in complaints may not appear here because they were not linked to an account. Use your tracking number to check their status, or contact your barangay office or the
          Municipal Office at{" "}
          <a
            href="tel:+63776330100"
            className="num font-semibold text-accent-700 underline underline-offset-4"
          >
            (077) 633-0100
          </a>{" "}
          during office hours, Monday to Friday, 8:00 AM to 5:00 PM.
        </p>
      </section>
    </div>
  );
}
