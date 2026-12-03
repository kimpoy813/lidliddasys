import type { Metadata } from "next";
import Link from "next/link";
import {
  FilePlus2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { complaints, barangayName } from "@/lib/data";

export const metadata: Metadata = {
  title: "My Complaints | BaraAction",
};

const openStatuses = ["Submitted", "Under Review", "Assigned", "In Progress", "Reopened"];

export default function ResidentDashboardPage() {
  const myComplaints = complaints
    .filter((c) => c.complainantName === "Juan Dela Cruz" || c.id === "cmp-001")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const open = myComplaints.filter((c) => openStatuses.includes(c.status));
  const inProgress = myComplaints.filter((c) =>
    ["Assigned", "In Progress", "Under Review"].includes(c.status)
  ).length;
  const resolved = myComplaints.filter((c) =>
    ["Resolved", "Closed"].includes(c.status)
  ).length;

  const needsYou = myComplaints.filter((c) => c.status === "Resolved");

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-[1.15] tracking-tight text-brand-navy">
            My complaints
          </h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
            Follow the progress of each complaint and see what the barangay has
            done so far.
          </p>
        </div>
        <Link href="/resident/file" className="shrink-0">
          <Button size="lg">
            <FilePlus2 size={17} aria-hidden="true" />
            File a complaint
          </Button>
        </Link>
      </div>

      {/* Action prompt: only shown when the resident actually has to do something */}
      {needsYou.length > 0 && (
        <section className="border-y border-border border-l-[3px] border-l-brand-gold bg-warning-surface px-4 py-3.5">
          <div>
            <div>
              <h2 className="text-[15px] font-semibold text-[#5C3A09]">
                {needsYou.length === 1
                  ? "One complaint needs your confirmation"
                  : `${needsYou.length} complaints need your confirmation`}
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[#5C3A09]">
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
                      className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#5C3A09] underline underline-offset-4"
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

      {/* Counts as a ruled ledger, matching the staff workspace */}
      <dl className="grid grid-cols-2 border-t-2 border-brand-navy bg-surface sm:grid-cols-4">
        <div className="border-b border-border px-4 py-4 sm:border-b-0 sm:border-r">
          <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.07em] text-text-secondary">
            Total filed
          </dt>
          <dd className="tnum mt-1.5 font-heading text-[26px] font-semibold leading-none text-brand-navy">
            {myComplaints.length}
          </dd>
        </div>
        <div className="border-b border-border px-4 py-4 sm:border-b-0 sm:border-r">
          <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.07em] text-text-secondary">
            Still open
          </dt>
          <dd className="tnum mt-1.5 font-heading text-[26px] font-semibold leading-none text-brand-navy">
            {open.length}
          </dd>
        </div>
        <div className="border-b border-border px-4 py-4 sm:border-b-0 sm:border-r">
          <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.07em] text-text-secondary">
            In progress
          </dt>
          <dd className="tnum mt-1.5 font-heading text-[26px] font-semibold leading-none text-brand-navy">
            {inProgress}
          </dd>
        </div>
        <div className="border-b border-border px-4 py-4 sm:border-b-0">
          <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.07em] text-text-secondary">
            Resolved
          </dt>
          <dd className="tnum mt-1.5 font-heading text-[26px] font-semibold leading-none text-brand-navy">
            {resolved}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="resident-records">
        <div className="flex items-end justify-between gap-4 border-b-2 border-brand-navy pb-2">
          <h2
            id="resident-records"
            className="text-[17px] font-semibold text-brand-navy"
          >
            Complaint records
          </h2>
          <span className="tnum text-[13px] text-text-secondary">
            {myComplaints.length} record{myComplaints.length === 1 ? "" : "s"}
          </span>
        </div>

        {myComplaints.length === 0 ? (
          <div className="border border-t-0 border-border bg-surface px-6 py-16 text-center">
            <p className="text-[17px] font-semibold text-brand-navy">
              No complaints filed yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[14px] leading-relaxed text-text-secondary">
              When you file a complaint it will appear here with its status and
              full history.
            </p>
            <Link href="/resident/file" className="mt-5 inline-block">
              <Button>File your first complaint</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking number</th>
                    <th>Complaint</th>
                    <th>Filed</th>
                    <th>Status</th>
                    <th>Latest update</th>
                    <th className="text-right">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {myComplaints.map((c) => {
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
                            {barangayName(c.barangayId)} · {c.category}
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
                            {latest?.title ?? "No updates yet"}
                          </span>
                          <span className="tnum text-[13px] text-text-muted">
                            {c.updatedAt}
                          </span>
                        </td>
                        <td className="text-right">
                          <Link
                            href={`/resident/complaints/${c.id}`}
                            className="inline-flex items-center gap-1 text-[14px] font-semibold text-brand-blue hover:underline"
                          >
                            Details
                            <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border border border-t-0 border-border bg-surface md:hidden">
              {myComplaints.map((c) => {
                const latest = c.timeline[c.timeline.length - 1];
                return (
                  <li key={c.id} className="px-4 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="tnum text-[14px] font-semibold text-brand-blue">
                        {c.trackingNumber}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="mt-1.5 font-heading text-[16px] font-semibold leading-snug text-brand-navy">
                      {c.title}
                    </h3>
                    <p className="tnum mt-1 text-[13px] text-text-secondary">
                      {barangayName(c.barangayId)} · Filed {c.dateFiled}
                    </p>
                    <p className="mt-2 text-[14px] text-text-secondary">
                      {latest?.title ?? "No updates yet"}
                    </p>
                    <Link
                      href={`/resident/complaints/${c.id}`}
                      className="mt-3 inline-flex min-h-9 items-center gap-1 text-[15px] font-semibold text-brand-blue"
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

      <section className="border border-border bg-surface px-5 py-4">
        <h2 className="font-heading text-[17px] font-semibold text-brand-navy">
          Need assistance?
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-text-secondary">
          For questions about a complaint, contact your barangay office or the
          Municipal Office at{" "}
          <a
            href="tel:+63776330100"
            className="tnum font-semibold text-brand-blue underline underline-offset-4"
          >
            (077) 633-0100
          </a>{" "}
          during office hours, Monday to Friday, 8:00 AM to 5:00 PM.
        </p>
      </section>
    </div>
  );
}
