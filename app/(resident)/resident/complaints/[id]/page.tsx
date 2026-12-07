import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Calendar,
  Printer,
  FileText,
  Clock3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaintById, getResidentComplaintIds } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { Evidence } from "@/components/complaint/evidence";
import { ResolutionActions } from "@/components/resident/resolution-actions";

export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * One complaint, as the person who filed it sees it.
 *
 * Reading order follows the question a resident actually asks: what is this,
 * where is it now, what does it say, what did I attach, what has happened.
 * The case reference is printed as a reference (mono), the stage rail is a
 * harline sequence rather than a row of coloured discs, and every "what
 * happens next" note states one next step.
 */
export default async function ResidentComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [complaint, barangays] = await Promise.all([
    getComplaintById(id),
    getBarangays(),
  ]);
  const session = await getSession();
  if (!session || session.role !== "resident") notFound();
  const ownedIds = await getResidentComplaintIds(session.userId);
  if (!complaint || !ownedIds.has(id)) notFound();
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  const nextStep =
    complaint.status === "Resolved"
      ? "Confirm whether the concern was fixed. If it is still there, reopen the complaint and the barangay will review it again."
      : complaint.status === "Closed"
        ? "This complaint is closed. If the concern returns, file a new complaint or contact your barangay office."
        : complaint.status === "Rejected"
          ? "The complaint was not accepted. The reason is shown on this page. Contact the barangay office if you need clarification."
          : complaint.status === "Submitted"
            ? "The barangay will review the details, usually within a few working days."
            : complaint.status === "Under Review"
              ? "The barangay will confirm the details and decide who handles the case."
              : complaint.status === "Assigned"
                ? "This complaint has a legacy status. Contact your barangay office for an update."
                : complaint.status === "Hearing Scheduled"
                  ? "A hearing has been called: you and the other party are asked to appear before the barangay. The date is shown under case details."
                  : "Work is underway. A resolution will be recorded once the concern is addressed.";

  const stageOrder = ["Submitted", "Under Review", "Hearing Scheduled", "In Progress"];
  const settled = ["Resolved", "Closed"].includes(complaint.status);
  const stageIndex = settled ? stageOrder.length : stageOrder.indexOf(complaint.status);

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <Link
        href="/resident"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-secondary transition-colors hover:text-text-primary"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        All my complaints
      </Link>

      {/* Case plate -------------------------------------------------------- */}
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="ref text-[12.5px] font-medium text-accent-700">
            {complaint.trackingNumber}
          </span>
          <StatusBadge status={complaint.status} />
        </div>
        <h1 className="mt-3 max-w-[30ch] font-heading text-[27px] font-semibold leading-[1.15] tracking-[-0.02em] text-text-primary">
          {complaint.title}
        </h1>
        <dl className="mt-4 grid grid-cols-2 gap-px border border-border-tint bg-border-tint sm:grid-cols-3">
          {[
            { dt: "Filed", dd: complaint.dateFiled, icon: Calendar, mono: true },
            { dt: "Barangay", dd: barangay?.name ?? "—", icon: MapPin, mono: false },
            { dt: "Category", dd: complaint.category, icon: FileText, mono: false },
          ].map((cell) => (
            <div key={cell.dt} className="bg-surface px-3.5 py-3">
              <dt className="docket-head">{cell.dt}</dt>
              <dd
                className={`mt-1 flex items-center gap-1.5 text-[13.5px] font-medium text-text-primary ${
                  cell.mono ? "num" : ""
                }`}
              >
                <cell.icon size={13} className="shrink-0 text-text-faint" aria-hidden="true" />
                {cell.dd}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Progress --------------------------------------------------------- */}
      <section className="border border-border bg-surface" aria-labelledby="progress-head">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border px-4 py-3">
          <h2 id="progress-head" className="text-[13px] font-semibold text-text-primary">
            Progress
          </h2>
          <p className="num text-[11.5px] text-text-muted">
            Updated {complaint.updatedAt}
          </p>
        </div>
        <ol className="grid sm:grid-cols-4">
          {["Filed", "Reviewed", "Hearing", "In progress"].map((label, index) => {
            const reached = settled || index <= stageIndex;
            const current = !settled && index === stageIndex;
            return (
              <li
                key={label}
                className="relative border-b border-border px-4 py-3 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0"
              >
                <span
                  className={`absolute inset-x-0 top-0 h-[2px] ${
                    current ? "bg-[var(--stamp-600)]" : reached ? "bg-accent-300" : "bg-transparent"
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`num text-[10.5px] ${
                    current ? "text-[var(--stamp-700)]" : "text-text-faint"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className={`mt-1 block text-[13px] leading-snug ${
                    current
                      ? "font-semibold text-text-primary"
                      : reached
                        ? "text-text-secondary"
                        : "text-text-muted"
                  }`}
                >
                  {label}
                  {current && <span className="ml-1.5 font-normal text-text-muted">now</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="flex gap-3 border-t border-border-tint bg-tint-25 px-4 py-3.5">
          <Clock3 size={16} className="shrink-0 self-start text-accent-700" aria-hidden="true" />
          <div>
            <p className="text-[12px] font-semibold text-text-secondary">
              {complaint.status === "Resolved" ? "Action needed from you" : "What happens next"}
            </p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-text-primary">{nextStep}</p>
          </div>
        </div>
      </section>

      {/* Resolution, when there is one ------------------------------------ */}
      {complaint.status === "Resolved" && (
        <section className="border border-[var(--success-200)] bg-success-50 px-4 py-4" aria-labelledby="resolved-head">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-success-700" aria-hidden="true" />
            <h2 id="resolved-head" className="text-[13px] font-semibold text-success-700">
              Recorded as resolved
            </h2>
          </div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-text-primary">{complaint.resolution}</p>
          <ResolutionActions complaintId={complaint.id} />
        </section>
      )}

      {/* The complaint itself ---------------------------------------------- */}
      <section className="border border-border bg-surface" aria-labelledby="details-head">
        <div className="border-b border-border px-4 py-3">
          <h2 id="details-head" className="text-[13px] font-semibold text-text-primary">
            Case details
          </h2>
        </div>
        <div className="px-4 py-4">
          <p className="text-[14.5px] leading-relaxed text-text-primary">{complaint.description}</p>
          <dl className="meta-list mt-5 border-t border-border pt-1">
            <div>
              <dt>Date of incident</dt>
              <dd className="num">{complaint.incidentDate}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{complaint.incidentLocation}</dd>
            </div>
            <div>
              <dt>Channel</dt>
              <dd>{complaint.channel}</dd>
            </div>
            {complaint.personsInvolved && (
              <div>
                <dt>Persons involved</dt>
                <dd className="whitespace-pre-wrap font-normal">{complaint.personsInvolved}</dd>
              </div>
            )}
            {complaint.status === "Hearing Scheduled" && complaint.hearingAt && (
              <div>
                <dt>Hearing</dt>
                <dd>
                  <span className="num font-semibold">{complaint.hearingAt}</span>
                  <span className="text-text-muted"> · </span>
                  {complaint.hearingWhere ?? "Barangay Hall"}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {/* Evidence --------------------------------------------------------- */}
      <section className="border border-border bg-surface" aria-labelledby="supporting-evidence">
        <div className="border-b border-border px-4 py-3">
          <h2
            id="supporting-evidence"
            tabIndex={-1}
            className="scroll-mt-6 text-[13px] font-semibold text-text-primary"
          >
            Supporting evidence
          </h2>
        </div>
        <div className="px-4 py-4">
          <Evidence complaintId={complaint.id} files={complaint.evidence} />
        </div>
      </section>

      {/* Timeline --------------------------------------------------------- */}
      <section className="border border-border bg-surface" aria-labelledby="timeline-head">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border px-4 py-3">
          <h2 id="timeline-head" className="text-[13px] font-semibold text-text-primary">
            Record of actions
          </h2>
          <p className="text-[11.5px] text-text-muted">Oldest first</p>
        </div>
        <ol className="px-4 py-4">
          {complaint.timeline.map((entry, i) => {
            const latest = i === complaint.timeline.length - 1;
            return (
              <li key={entry.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                {!latest && (
                  <span
                    className="absolute top-4 bottom-0 left-[4.5px] w-px bg-border-strong"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative z-10 mt-1.5 h-[10px] w-[10px] shrink-0 rounded-[1px] border ${
                    latest
                      ? "border-[var(--stamp-600)] bg-[var(--stamp-600)]"
                      : "border-border-strong bg-surface"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <p className="text-[13.5px] font-semibold text-text-primary">{entry.title}</p>
                    <StatusBadge status={entry.status} />
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                    {entry.description}
                  </p>
                  <p className="num mt-1 text-[11px] text-text-faint">{entry.date}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
        <Link href={`/print/complaint?id=${complaint.id}`}>
          <Button variant="secondary">
            <Printer size={15} aria-hidden="true" />
            Print acknowledgment
          </Button>
        </Link>
        <Link href="/resident">
          <Button variant="ghost">Back to my complaints</Button>
        </Link>
        <p className="ml-auto text-[13px] text-text-secondary">
          Need help?{" "}
          <a
            href="tel:+63776330100"
            className="num font-semibold text-accent-700 underline underline-offset-4"
          >
            (077) 633-0100
          </a>
        </p>
      </div>
    </div>
  );
}
