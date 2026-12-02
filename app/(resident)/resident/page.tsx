import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, ArrowRight, FileText, Clock3, CheckCircle2, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { complaints } from "@/lib/data";

export const metadata: Metadata = {
  title: "My Complaints — BaraAction",
};

export default function ResidentDashboardPage() {
  const myComplaints = complaints.filter(
    (c) => c.complainantName === "Juan Dela Cruz" || c.id === "cmp-001"
  );
  const inProgress = myComplaints.filter((c) =>
    ["Assigned", "In Progress", "Under Review"].includes(c.status)
  ).length;
  const resolved = myComplaints.filter((c) =>
    ["Resolved", "Closed"].includes(c.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-text-primary">
            My Complaints
          </h1>
          <p className="mt-1 text-[13.5px] text-text-secondary">
            View your submitted complaints and monitor their handling progress.
          </p>
        </div>
        <Link href="/resident/file" className="shrink-0">
          <Button size="lg">
            <FilePlus2 size={17} aria-hidden="true" />
            File a Complaint
          </Button>
        </Link>
      </div>

      {/* Compact summary statistics */}
      <div className="grid grid-cols-3 bg-surface border border-border rounded-lg divide-x divide-border">
        <div className="px-4 sm:px-5 py-4">
          <div className="flex items-center gap-2">
            <Inbox size={15} className="text-brand-blue" aria-hidden="true" />
            <p className="text-[11.5px] font-medium text-text-muted">Submitted</p>
          </div>
          <p className="tnum mt-1.5 text-[24px] font-semibold text-text-primary">
            {myComplaints.length}
          </p>
        </div>
        <div className="px-4 sm:px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock3 size={15} className="text-[#8A570F]" aria-hidden="true" />
            <p className="text-[11.5px] font-medium text-text-muted">In Progress</p>
          </div>
          <p className="tnum mt-1.5 text-[24px] font-semibold text-text-primary">
            {inProgress}
          </p>
        </div>
        <div className="px-4 sm:px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-brand-green" aria-hidden="true" />
            <p className="text-[11.5px] font-medium text-text-muted">Resolved</p>
          </div>
          <p className="tnum mt-1.5 text-[24px] font-semibold text-text-primary">
            {resolved}
          </p>
        </div>
      </div>

      {/* Complaints list — table on desktop, records on mobile */}
      <section className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Submitted complaints
          </h2>
          <span className="tnum text-[12px] text-text-muted">
            {myComplaints.length} record{myComplaints.length === 1 ? "" : "s"}
          </span>
        </div>

        {myComplaints.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <FileText size={26} className="mx-auto text-text-muted" aria-hidden="true" />
            <p className="mt-3 text-[14px] font-medium text-text-primary">
              No complaints filed yet
            </p>
            <p className="mt-1 text-[12.5px] text-text-muted">
              File a complaint to report a community concern.
            </p>
            <Link href="/resident/file" className="mt-4 inline-block">
              <Button size="sm">File a Complaint</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking Number</th>
                    <th>Complaint Title</th>
                    <th>Submission Date</th>
                    <th>Current Status</th>
                    <th>Latest Update</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myComplaints.map((c) => (
                    <tr key={c.id}>
                      <td className="tnum font-medium text-brand-blue">
                        <Link href={`/resident/complaints/${c.id}`} className="hover:underline">
                          {c.trackingNumber}
                        </Link>
                      </td>
                      <td className="max-w-[260px]">
                        <span className="block truncate">{c.title}</span>
                      </td>
                      <td className="tnum text-text-secondary">{c.dateFiled}</td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="max-w-[220px]">
                        <span className="block truncate text-text-secondary">
                          {c.timeline[c.timeline.length - 1]?.title}
                        </span>
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/resident/complaints/${c.id}`}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue hover:underline"
                        >
                          View details
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile records — no horizontal overflow */}
            <ul className="md:hidden divide-y divide-[#ECEFF3]">
              {myComplaints.map((c) => (
                <li key={c.id} className="px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="tnum text-[12.5px] font-semibold text-brand-blue">
                      {c.trackingNumber}
                    </span>
                    <StatusBadge status={c.status} />
                  </div>
                  <h3 className="mt-1.5 text-[14px] font-medium text-text-primary leading-snug">
                    {c.title}
                  </h3>
                  <p className="mt-1 tnum text-[12px] text-text-muted">
                    Filed {c.dateFiled}
                  </p>
                  <p className="mt-2 text-[12.5px] text-text-secondary">
                    {c.timeline[c.timeline.length - 1]?.title}
                  </p>
                  <Link
                    href={`/resident/complaints/${c.id}`}
                    className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue"
                  >
                    View details
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className="rounded-lg border border-[#D7E0F1] bg-surface-muted px-5 py-4">
        <h2 className="text-[14px] font-semibold text-text-primary">
          Need assistance?
        </h2>
        <p className="mt-1 text-[12.5px] text-text-secondary leading-relaxed">
          For questions about your complaint, contact your barangay office or the
          Municipal Office at (077) 633-0100 during office hours.
        </p>
      </div>
    </div>
  );
}