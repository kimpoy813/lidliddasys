import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import Link from "next/link";
import { FilePlus2, ArrowRight, AlertCircle, Eye, Printer } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatusJourney } from "@/components/complaint/status-journey";
import { getBarangays, getComplaints, getResidentComplaintIds } from "@/lib/repository";
import { barangayLabel, residentComplaints } from "@/lib/dataset";
import { getSession } from "@/lib/session-server";
import { LocalizedText } from "@/components/i18n/language-provider";

const PAGE_SIZE = 10;


export const metadata: Metadata = {
  title: "My Complaints | BaraAction",
};

export const dynamic = "force-dynamic";

const openStatuses = ["Submitted", "Under Review", "Assigned", "Hearing Scheduled", "In Progress", "Reopened"];

export default async function ResidentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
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

  // New records first: the one a resident came to check is the one they just
  // filed or the one that just moved.
  const ordered = [...myComplaints].sort((a, b) => (b.dateFiled ?? "").localeCompare(a.dateFiled ?? ""));
  const pages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const parsedPage = Number((await searchParams).page);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, pages) : 1;
  const pageRows = ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageUrl = (targetPage: number) =>
    targetPage > 1 ? `/resident?page=${targetPage}` : "/resident";

  return (
    <div className="space-y-8">
      <PageHeader
        icon={<BrandGraphicIcon name="case-records" size={30} />}
        title="My complaints"
        description={
          <LocalizedText>Follow the progress of each complaint and see what the barangay has
          done so far.
        </LocalizedText>}
      >
        <RefreshRecords />
        <ButtonLink href="/resident/file" size="md" className="shrink-0">
          <FilePlus2 size={15} aria-hidden="true" />
          <LocalizedText>File a complaint</LocalizedText>
        </ButtonLink>
      </PageHeader>

      {/* Action prompt: only shown when the resident actually has to do something */}
      {needsYou.length > 0 && (
        <section className="rounded-lg border border-[var(--warning-200)] bg-warning-50 px-3.5 py-3">
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 shrink-0 items-center text-[var(--warning-600)]">
              <AlertCircle size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--warning-700)]">
                <LocalizedText
                  message={needsYou.length === 1
                    ? "One complaint needs your confirmation"
                    : "{count} complaints need your confirmation"}
                  values={{ count: needsYou.length }}
                />
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-[var(--warning-700)]">
                <LocalizedText>
                  {needsYou.length === 1
                    ? "The barangay marked a complaint as resolved. Confirm the fix, or reopen it if the problem is still there."
                    : "The barangay marked these complaints as resolved. Confirm the fixes, or reopen them if the problems are still there."}
                </LocalizedText>
              </p>
              <ul className="mt-2 space-y-1">
                {needsYou.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/resident/complaints/${c.id}`}
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--warning-700)] hover:underline"
                    >
                      {c.trackingNumber}<LocalizedText>: </LocalizedText>{c.title}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* One summary panel, not two: the four figures and the one bar a
          resident actually reads (how much is closed out) sit together, so
          the page's first screen answers "where do things stand" in a single
          glance. */}
      <section className="overflow-hidden rounded-lg border border-border-tint bg-tint-50">
        <dl className="grid grid-cols-2 sm:grid-cols-4">
          <div className="border-b border-r border-border-tint px-4 py-3.5 sm:border-b-0">
            <dt className="text-[11px] font-medium leading-tight text-text-secondary">
              <LocalizedText>Total filed
            </LocalizedText></dt>
            <dd className="tnum mt-1.5 font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
              {myComplaints.length}
            </dd>
          </div>
          <div className="border-b border-border-tint px-4 py-3.5 sm:border-b-0 sm:border-r">
            <dt className="text-[11px] font-medium leading-tight text-text-secondary">
              <LocalizedText>Still open
            </LocalizedText></dt>
            <dd className="tnum mt-1.5 font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
              {open.length}
            </dd>
          </div>
          <div className="border-r border-border-tint px-4 py-3.5">
            <dt className="text-[11px] font-medium leading-tight text-text-secondary">
              <LocalizedText>In progress
            </LocalizedText></dt>
            <dd className="tnum mt-1.5 font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
              {inProgress}
            </dd>
          </div>
          <div className="px-4 py-3.5">
            <dt className="text-[11px] font-medium leading-tight text-text-secondary">
              <LocalizedText>Resolved
            </LocalizedText></dt>
            <dd className="tnum mt-1.5 font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
              {resolved}
            </dd>
          </div>
        </dl>
        {/* Completion is the one number a resident actually cares about, so it
            gets a bar rather than a fifth figure to read. Width is the real
            ratio; an empty register shows an honest empty track. */}
        {myComplaints.length > 0 && (
          <div className="border-t border-border-tint bg-surface px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[12px] font-medium text-text-muted">
                <LocalizedText>Closed out
              </LocalizedText></p>
              <p className="tnum text-[12px] font-medium text-text-secondary">
                {resolved} <LocalizedText>of </LocalizedText>{myComplaints.length}
              </p>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-tint-100"
              role="img"
              aria-labelledby="resident-resolution-label"
            >
              <span
                className="block h-full rounded-full bg-[var(--success-600)] transition-[width] duration-150 motion-reduce:transition-none"
                style={{ width: `${Math.round((resolved / myComplaints.length) * 100)}%` }}
              />
            </div>
            <p id="resident-resolution-label" className="sr-only">
              <LocalizedText
                message="{resolved} of {total} complaints resolved"
                values={{ resolved, total: myComplaints.length }}
              />
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="resident-records">
        <div className="flex items-end justify-between gap-4 border-b border-border-tint pb-2">
          <h2
            id="resident-records"
            className="text-[18px] font-semibold text-text-primary"
          >
            <LocalizedText>Complaint records
          </LocalizedText></h2>
          <span className="tnum text-[13px] text-text-secondary">
            <LocalizedText
              message={myComplaints.length === 1 ? "{count} record" : "{count} records"}
              values={{ count: myComplaints.length }}
            />
          </span>
        </div>

        {myComplaints.length === 0 ? (
          <EmptyState
            illustration="case-records"
            title={<LocalizedText>No complaints filed yet</LocalizedText>}
            action={
              <Link
                href="/resident/file"
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-[13.5px] font-medium text-white hover:bg-primary-hover"
              >
                <LocalizedText>File your first complaint</LocalizedText>
              </Link>
            }
          >
            <LocalizedText>A filed complaint appears here with its current status. Open it to see the available case timeline.</LocalizedText>
          </EmptyState>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface xl:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th><LocalizedText>Tracking number</LocalizedText></th>
                    <th><LocalizedText>Complaint</LocalizedText></th>
                    <th><LocalizedText>Filed</LocalizedText></th>
                    <th><LocalizedText>Status</LocalizedText></th>
                    <th><LocalizedText>Latest update</LocalizedText></th>
                    <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((c) => {
                    const latest = c.timeline[c.timeline.length - 1];
                    return (
                      <tr key={c.id}>
                        <td className="tnum whitespace-nowrap font-semibold text-brand-blue">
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
                          <span className="text-[13px] text-text-muted">
                            {barangayLabel(barangays, c.barangayId)} <LocalizedText>· </LocalizedText>{c.category}
                          </span>
                        </td>
                        <td className="tnum whitespace-nowrap text-text-secondary">
                          {c.dateFiled}
                        </td>
                        <td>
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="max-w-[260px]">
                          <span className="block truncate text-text-secondary">
                            {latest?.title ?? <LocalizedText>No updates yet</LocalizedText>}
                          </span>
                          <span className="tnum text-[13px] text-text-muted">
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
            <ul className="overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border xl:hidden">
              {pageRows.map((c) => {
                const latest = c.timeline[c.timeline.length - 1];
                return (
                  <li key={c.id} className="px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="tnum min-w-0 break-all text-[14px] font-semibold text-brand-blue">
                        {c.trackingNumber}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="mt-1.5 text-[14px] font-semibold leading-snug text-text-primary">
                      {c.title}
                    </h3>
                    <p className="tnum mt-1 text-[13px] text-text-secondary">
                      {barangayLabel(barangays, c.barangayId)} <LocalizedText>· Filed </LocalizedText>{c.dateFiled}
                    </p>
                    {/* Where the record sits in the four-stage journey: a chip
                        names the state, the stepper shows what is left. */}
                    <div className="mt-2.5">
                      <StatusJourney status={c.status} />
                    </div>
                    <p className="mt-2 text-[14px] text-text-secondary">
                      {latest?.title ?? <LocalizedText>No updates yet</LocalizedText>}
                    </p>
                    <Link
                      href={`/resident/complaints/${c.id}`}
                      className="mt-3 inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-brand-blue hover:underline"
                    >
                      <LocalizedText>View details
                      </LocalizedText><ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>

            {pages > 1 && (
              <Pagination
                page={page}
                pages={pages}
                hrefFor={pageUrl}
                from={(page - 1) * PAGE_SIZE + 1}
                to={Math.min(page * PAGE_SIZE, ordered.length)}
                total={ordered.length}
                className="pt-2"
              />
            )}
          </>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface px-4 py-3.5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          <LocalizedText>Need assistance?
        </LocalizedText></h2>
        <p className="mt-1 text-[15px] leading-relaxed text-text-secondary">
          <LocalizedText>Older or walk-in complaints may not appear here if they are not linked to your account. Try the</LocalizedText>{" "}
          <Link href="/track" className="font-medium text-brand-blue underline underline-offset-4">
            <LocalizedText>public tracker
          </LocalizedText></Link>{" "}
          <LocalizedText>for a limited summary when tracking is enabled for that record. A missing result does not confirm that no complaint exists. Contact your barangay office or the
          Municipal Office at</LocalizedText>{" "}
          <a
            href="tel:+63776330100"
            className="tnum font-semibold text-brand-blue underline underline-offset-4"
          >
            <LocalizedText>(077) 633-0100
          </LocalizedText></a>{" "}
          <LocalizedText>during office hours, Monday to Friday, 8:00 AM to 5:00 PM.
        </LocalizedText></p>
      </section>
    </div>
  );
}
