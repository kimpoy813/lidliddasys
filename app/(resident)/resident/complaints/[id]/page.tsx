import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Calendar,
  Printer,
  FileText,
} from "lucide-react";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { PersonsList } from "@/components/complaint/persons-list";
import { getBarangays, getComplaintById, getResidentComplaintIds } from "@/lib/repository";
import { getHearingsForComplaint } from "@/lib/hearings";
import { formatHearingDate } from "@/lib/hearing-format";
import { currentSessionHash, getSession } from "@/lib/session-server";
import { hasGrant } from "@/lib/complaint-access";
import { Evidence } from "@/components/complaint/evidence";
import { ResolutionActions } from "@/components/resident/resolution-actions";
import { LocalizedText } from "@/components/i18n/language-provider";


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
  const session = await getSession();
  if (!session || session.role !== "resident") notFound();
  const ownedIds = await getResidentComplaintIds(session.userId);
  if (!complaint || !ownedIds.has(id)) notFound();

  // Spec §5: even the owner must present the tracking number. Owning a record
  // is what decides whether verification can succeed; it is not a substitute
  // for verifying, because a shared or left-open device would otherwise expose
  // every complaint the account holds.
  const sessionHash = await currentSessionHash();
  const verified =
    sessionHash ? await hasGrant(sessionHash, complaint.id) : false;
  if (!verified) {
    redirect(`/resident/verify?next=${encodeURIComponent(`/resident/complaints/${id}`)}`);
  }
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  // The resident sees the date of the next sitting, and nothing else about it:
  // internal remarks and attendance notes are working notes, not a notice. The
  // complaint row's hearing_at is kept in step by the hearings route; this read
  // makes the line survive a rescheduled hearing.
  const hearings = await getHearingsForComplaint(complaint.id);
  const nextHearing = hearings.find(
    (h) => h.status === "Scheduled" || h.status === "Rescheduled"
  );

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link
        href="/resident"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to My Complaints
      </LocalizedText></Link>

      <div className="rounded-lg border border-border bg-surface px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="tnum min-w-0 break-all text-[14px] font-semibold text-brand-blue">
            {complaint.trackingNumber}
          </span>
          <StatusBadge status={complaint.status} />
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <BrandGraphicIcon name="case-records" size={25} />
          <h1 className="min-w-0 font-heading text-[20px] font-bold tracking-tight text-text-primary leading-snug">
            {complaint.title}
          </h1>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={14} className="text-text-muted" aria-hidden="true" />
            <LocalizedText>Filed </LocalizedText><span className="tnum">{complaint.dateFiled}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} className="text-text-muted" aria-hidden="true" />
            <LocalizedText>Barangay </LocalizedText>{barangay?.name}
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
            <LocalizedText>Progress
          </LocalizedText></h2>
          <span className="text-[14px] text-text-secondary">
            <LocalizedText>Last updated </LocalizedText><span className="tnum">{complaint.updatedAt}</span>
          </span>
        </div>
        <ol className="relative grid gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {["Submitted", "Under review", "In progress", "Resolved"].map((label, index) => {
            const stageOrder = ["Submitted", "Under Review", "In Progress", "Resolved"];
            // The four stages are the state, so "Resolved" is the fourth step
            // rather than a step beyond the bar.
            const stageIndex = stageOrder.indexOf(complaint.status);
            const reached = index <= stageIndex;
            const current = index === stageIndex;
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
                    <span className="ml-1.5 font-normal text-text-muted"><LocalizedText>(current)</LocalizedText></span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-border-tint bg-tint-50 px-5 py-4">
          <p className="text-[12px] font-medium text-accent-700">
            <LocalizedText>
              {complaint.status === "Resolved"
                ? "Action needed from you"
                : "What happens next"}
            </LocalizedText>
          </p>
          <p className="mt-1 text-[14px] leading-relaxed text-text-primary">
            <LocalizedText>
              {complaint.status === "Resolved"
                ? "The concern has been addressed. The resolution and the actions taken are recorded below."
                : complaint.status === "Submitted"
                  ? "The barangay will review the details, usually within a few working days."
                  : complaint.status === "Under Review"
                    ? "The barangay is validating the details and deciding the next step."
                    : complaint.hearingAt
                      ? "A hearing has been called: you and the other party are asked to appear before the barangay. The date is shown in the case details below."
                      : "Work is underway. A resolution will be recorded once the concern is addressed."}
            </LocalizedText>
          </p>
        </div>
      </section>

      {complaint.status === "Resolved" && (
        <div className="rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-brand-green" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold text-brand-green">
              <LocalizedText>This complaint has been resolved
            </LocalizedText></h2>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-[#067647]">
            {complaint.resolution}
          </p>
          <ResolutionActions complaintId={complaint.id} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          <LocalizedText>Complaint details
        </LocalizedText></h2>
        <p className="mt-2.5 text-[14px] leading-relaxed text-text-secondary">
          {complaint.description}
        </p>
        <dl className="mt-5 grid sm:grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              <LocalizedText>Date of incident
            </LocalizedText></dt>
            <dd className="tnum mt-1 text-[14px] text-text-primary">
              {complaint.incidentDate}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              <LocalizedText>Location
            </LocalizedText></dt>
            <dd className="mt-1 text-[14px] text-text-primary">
              {complaint.incidentLocation}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              <LocalizedText>Submission channel
            </LocalizedText></dt>
            <dd className="mt-1 text-[14px] text-text-primary">{complaint.channel}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] font-medium text-text-muted">
              <LocalizedText>Last updated
            </LocalizedText></dt>
            <dd className="tnum mt-1 text-[14px] text-text-primary">
              {complaint.updatedAt}
            </dd>
          </div>
          {(complaint.persons?.length || complaint.involvesOthers || complaint.personsInvolved) && (
            <div className="sm:col-span-2">
              <PersonsList complaint={complaint} tone="quiet" />
            </div>
          )}
          {complaint.hearingAt && (
            <div className="sm:col-span-2">
              <dt className="text-[12.5px] font-medium text-text-muted">
                <LocalizedText>Hearing
              </LocalizedText></dt>
              <dd className="mt-1 text-[14px] text-text-primary">
                <span className="tnum font-semibold">{complaint.hearingAt}</span>
                {" · "}
                {complaint.hearingWhere ?? <LocalizedText>Barangay Hall</LocalizedText>}
              </dd>
              {nextHearing && (
                <p className="mt-1 text-[13px] text-text-secondary">
                  <LocalizedText>Scheduled for </LocalizedText>{formatHearingDate(nextHearing.hearingAt)}<LocalizedText>. Bring
                  the acknowledgment slip with the tracking number.
                </LocalizedText></p>
              )}
            </div>
          )}
        </dl>
      </div>

      <div className="rounded-lg border border-border bg-surface px-5 py-5">
        <h2 id="supporting-evidence" tabIndex={-1} className="mb-3 scroll-mt-6 text-[15px] font-semibold text-text-primary"><LocalizedText>Supporting evidence</LocalizedText></h2>
        <Evidence complaintId={complaint.id} files={complaint.evidence} />
      </div>

      <div className="rounded-lg border border-border bg-surface px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          <LocalizedText>Complaint timeline
        </LocalizedText></h2>
        <p className="mt-0.5 text-[13px] text-text-muted">
          <LocalizedText>Status changes and actions taken on your complaint
        </LocalizedText></p>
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
            <LocalizedText>Print acknowledgment
          </LocalizedText></Button>
        </Link>
        <Link href="/resident">
          <Button variant="ghost"><LocalizedText>Back to my complaints</LocalizedText></Button>
        </Link>
        <p className="ml-auto text-[14px] text-text-secondary">
          <LocalizedText>Need help?</LocalizedText>{" "}
          <a
            href="tel:+63776330100"
            className="tnum font-semibold text-brand-blue underline underline-offset-4"
          >
            <LocalizedText>(077) 633-0100
          </LocalizedText></a>
        </p>
      </div>
    </div>
  );
}