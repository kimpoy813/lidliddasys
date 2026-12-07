import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Paperclip,
  CheckCircle2,
  MapPin,
  Calendar,
  Printer,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaintById } from "@/lib/repository";
import { ResolutionActions } from "@/components/resident/resolution-actions";

export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};

export const dynamic = "force-dynamic";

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
  if (!complaint) notFound();
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link
        href="/resident"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to My Complaints
      </Link>

      <div className="rounded-lg border border-border bg-surface shadow-xs px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="tnum text-[14px] font-semibold text-brand-blue">
            {complaint.trackingNumber}
          </span>
          <StatusBadge status={complaint.status} />
        </div>
        <h1 className="mt-2.5 font-heading text-[20px] font-bold tracking-tight text-text-primary leading-snug">
          {complaint.title}
        </h1>
        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={14} className="text-text-muted" aria-hidden="true" />
            Filed <span className="tnum">{complaint.dateFiled}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} className="text-text-muted" aria-hidden="true" />
            Barangay {barangay?.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={14} className="text-text-muted" aria-hidden="true" />
            {complaint.category}
          </span>
        </div>
      </div>

      {/* Plain-language progress: what stage it is at and what happens next */}
      <section className="border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Progress
          </h2>
          <span className="text-[14px] text-text-secondary">
            Last updated <span className="tnum">{complaint.updatedAt}</span>
          </span>
        </div>
        <ol className="relative grid gap-4 px-5 py-5 sm:grid-cols-3 lg:grid-cols-5">
          {[
            "Submitted",
            "Under review",
            "Assigned",
            "Hearing",
            "In progress",
          ].map((label, index) => {
            const stageOrder = [
              "Submitted",
              "Under Review",
              "Assigned",
              "Hearing Scheduled",
              "In Progress",
            ];
            const settled = ["Resolved", "Closed"].includes(complaint.status);
            const stageIndex = settled
              ? stageOrder.length
              : Math.max(0, stageOrder.indexOf(complaint.status));
            const reached = settled || index <= stageIndex;
            const current = !settled && index === stageIndex;
            return (
              <li key={label} className="flex items-start gap-2.5 sm:block">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                    current
                      ? "bg-primary text-white ring-4 ring-tint-200"
                      : reached
                        ? "bg-tint-200 text-accent-700"
                        : "border border-border bg-surface text-text-faint"
                  }`}
                  aria-hidden="true"
                >
                  {reached && !current ? <CheckCircle2 size={15} /> : index + 1}
                </span>
                <span
                  className={`mt-0.5 block text-[13.5px] leading-snug sm:mt-2 ${
                    current
                      ? "font-semibold text-accent-700"
                      : reached
                        ? "text-text-secondary"
                        : "text-text-muted"
                  }`}
                >
                  {label}
                  {current && (
                    <span className="ml-1.5 font-normal text-text-muted">(current)</span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-border-tint bg-tint-50 px-5 py-4">
          <p className="text-[12px] font-medium text-accent-700">
            {complaint.status === "Resolved"
              ? "Action needed from you"
              : "What happens next"}
          </p>
          <p className="mt-1 text-[14px] leading-relaxed text-text-primary">
            {complaint.status === "Resolved"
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
                        ? "Personnel are named. If this complaint is about a person, a hearing may be called so both sides can be heard."
                        : complaint.status === "Hearing Scheduled"
                          ? "A hearing has been called: you and the other party are asked to appear before the barangay. The date is shown in the case details below."
                          : "Work is underway. A resolution will be recorded once the concern is addressed."}
          </p>
        </div>
      </section>

      {complaint.status === "Resolved" && (
        <div className="rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-brand-green" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold text-brand-green">
              This complaint has been resolved
            </h2>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-[#067647]">
            {complaint.resolution}
          </p>
          <ResolutionActions complaintId={complaint.id} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface shadow-xs px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Complaint details
        </h2>
        <p className="mt-2.5 text-[14px] leading-relaxed text-text-secondary">
          {complaint.description}
        </p>
        <dl className="mt-5 grid sm:grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              Date of incident
            </dt>
            <dd className="tnum mt-1 text-[14px] text-text-primary">
              {complaint.incidentDate}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              Location
            </dt>
            <dd className="mt-1 text-[14px] text-text-primary">
              {complaint.incidentLocation}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              Submission channel
            </dt>
            <dd className="mt-1 text-[14px] text-text-primary">{complaint.channel}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              Last updated
            </dt>
            <dd className="tnum mt-1 text-[14px] text-text-primary">
              {complaint.updatedAt}
            </dd>
          </div>
          {complaint.personsInvolved && (
            <div className="sm:col-span-2">
              <dt className="text-[12.5px] font-medium text-text-muted">
                Persons involved
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-[14px] text-text-primary">
                {complaint.personsInvolved}
              </dd>
            </div>
          )}
          {complaint.status === "Hearing Scheduled" && complaint.hearingAt && (
            <div className="sm:col-span-2">
              <dt className="text-[12.5px] font-medium text-text-muted">
                Hearing
              </dt>
              <dd className="mt-1 text-[14px] text-text-primary">
                <span className="tnum font-semibold">{complaint.hearingAt}</span>
                {" · "}
                {complaint.hearingWhere ?? "Barangay Hall"}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {complaint.evidence.length > 0 && (
        <div className="rounded-lg border border-border bg-surface shadow-xs px-5 py-5">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Supporting evidence
          </h2>
          <ul className="mt-3.5 space-y-2">
            {complaint.evidence.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-[#F9FAFB] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip size={15} className="text-text-muted shrink-0" aria-hidden="true" />
                  <span className="text-[14px] text-text-primary truncate">
                    {file.name}
                  </span>
                </div>
                <span className="tnum text-[12.5px] text-text-muted shrink-0">
                  {file.size}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface shadow-xs px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Complaint timeline
        </h2>
        <p className="mt-0.5 text-[13px] text-text-muted">
          Status changes and actions taken on your complaint
        </p>
        <ol className="mt-5">
          {complaint.timeline.map((entry, i) => (
            <li key={entry.id} className="relative flex gap-3.5 pb-6 last:pb-0">
              {i < complaint.timeline.length - 1 && (
                <span
                  className="absolute left-[5px] top-3.5 bottom-0 w-px bg-border"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative mt-1.5 h-[11px] w-[11px] rounded-full border-2 shrink-0 ${
                  i === complaint.timeline.length - 1
                    ? "border-brand-blue bg-brand-blue"
                    : "border-[#D0D5DD] bg-surface"
                }`}
                aria-hidden="true"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-semibold text-text-primary">
                    {entry.title}
                  </p>
                  <StatusBadge status={entry.status} />
                </div>
                <p className="mt-1 text-[14px] text-text-secondary leading-relaxed">
                  {entry.description}
                </p>
                <p className="mt-1 tnum text-[12.5px] text-text-muted">
                  {entry.date}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
        <Link href={`/print/complaint?id=${complaint.id}`}>
          <Button variant="secondary">
            <Printer size={16} aria-hidden="true" />
            Print acknowledgment
          </Button>
        </Link>
        <Link href="/resident">
          <Button variant="ghost">Back to my complaints</Button>
        </Link>
        <p className="ml-auto text-[14px] text-text-secondary">
          Need help?{" "}
          <a
            href="tel:+63776330100"
            className="tnum font-semibold text-brand-blue underline underline-offset-4"
          >
            (077) 633-0100
          </a>
        </p>
      </div>
    </div>
  );
}