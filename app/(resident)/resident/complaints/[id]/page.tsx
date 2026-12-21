import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Calendar,
  Printer,
  FileText,
  Phone,
} from "lucide-react";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import {
  InsetNotice,
  RecordField,
  RecordHeader,
  RecordSection,
} from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/status-badge";
import { PersonsList } from "@/components/complaint/persons-list";
import { ComplaintProgress } from "@/components/complaint/progress";
import { ComplaintTimeline, TimelineCaption } from "@/components/complaint/timeline";
import { getBarangays, getComplaintById, getResidentComplaintIds } from "@/lib/repository";
import { getHearingsForComplaint } from "@/lib/hearings";
import { formatHearingDate } from "@/lib/hearing-format";
import { getSession } from "@/lib/session-server";
import { Evidence } from "@/components/complaint/evidence";
import { ResolutionActions } from "@/components/resident/resolution-actions";
import { LocalizedText } from "@/components/i18n/language-provider";
import { residentSafeTimeline } from "@/lib/kp-privacy";
import { getIdrCaseForComplaint, getKpCaseForComplaint } from "@/lib/kp-repository";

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
  const session = await getSession();
  if (!session || session.role !== "resident") notFound();

  // The account link is the authorization boundary. Check it on the server
  // before loading or rendering any private complaint fields.
  const ownedIds = await getResidentComplaintIds(session.userId);
  if (!ownedIds.has(id)) notFound();

  const [complaint, barangays] = await Promise.all([
    getComplaintById(id),
    getBarangays(),
  ]);
  if (!complaint) notFound();
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  const [hearings, kpCase, idrCase] = await Promise.all([
    getHearingsForComplaint(complaint.id),
    getKpCaseForComplaint(complaint.id),
    getIdrCaseForComplaint(complaint.id),
  ]);
  // KP/IDR working details and their hearing linkage are staff-only. A resident
  // receives only an ordinary complaint hearing notice, never a case identifier.
  const residentHearings = hearings.filter((hearing) => !hearing.kpCaseId && !hearing.idrCaseId);
  const nextHearing = residentHearings
    .filter((h) => h.status === "Scheduled" || h.status === "Rescheduled")
    .sort((a, b) => a.hearingAt.localeCompare(b.hearingAt))[0];
  const hasLinkedHearing = hearings.some((hearing) => hearing.kpCaseId || hearing.idrCaseId);
  const residentHeadline = nextHearing
    ? { at: formatHearingDate(nextHearing.hearingAt), where: nextHearing.venue }
    : !kpCase && !idrCase && !hasLinkedHearing && hearings.length === 0 && complaint.hearingAt
      ? { at: complaint.hearingAt, where: complaint.hearingWhere ?? "Barangay Hall" }
      : null;

  // Stored status, read as a string on purpose: a database created by an
  // earlier release can hold `Rejected` or `Closed`, which the type calls
  // historical but the row still carries.
  const storedStatus: string = complaint.status;
  const resolved = storedStatus === "Resolved";
  const rejected = Boolean(complaint.rejectionReason) || storedStatus === "Rejected";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/resident"
        className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to My Complaints</LocalizedText>
      </Link>

      <RecordHeader>
        <div className="px-5 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="tnum min-w-0 break-all text-[14px] font-semibold text-brand-blue">
              {complaint.trackingNumber}
            </span>
            <StatusBadge status={complaint.status} />
          </div>
          <div className="mt-2.5 flex items-center gap-2.5">
            <BrandGraphicIcon name="case-records" size={25} />
            <Heading as="h1" variant="record">
              {complaint.title}
            </Heading>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={14} className="text-text-muted" aria-hidden="true" />
              <LocalizedText>Filed </LocalizedText>
              <span className="tnum">{complaint.dateFiled}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-text-muted" aria-hidden="true" />
              <LocalizedText>Barangay </LocalizedText>
              {barangay?.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText size={14} className="text-text-muted" aria-hidden="true" />
              {complaint.category}
            </span>
          </div>
        </div>
      </RecordHeader>

      {/* Plain-language progress: what stage it is at and what happens next.
          The panel maps historical status labels onto that stage instead of
          leaving a declined case looking untouched. */}
      <ComplaintProgress
        status={complaint.status}
        hearingAt={residentHeadline?.at}
        nextHearingDate={nextHearing ? formatHearingDate(nextHearing.hearingAt) : undefined}
        hasResolution={Boolean(complaint.resolution)}
        updatedAt={complaint.updatedAt}
      />

      {rejected && (
        <InsetNotice tone="danger" className="px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} className="text-brand-red" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold text-[var(--danger-700)]">
              <LocalizedText>This complaint was not accepted</LocalizedText>
            </h2>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--danger-700)]">
            {complaint.rejectionReason ? (
              complaint.rejectionReason
            ) : (
              <LocalizedText>No reason was recorded with this status. Call the barangay office so they
              can look at the record with you.</LocalizedText>
            )}
          </p>
        </InsetNotice>
      )}

      {resolved && (
        <InsetNotice tone="success" className="px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-brand-green" aria-hidden="true" />
              <h2 className="text-[14px] font-semibold text-brand-green">
                <LocalizedText>This complaint has been resolved</LocalizedText>
              </h2>
            </div>
            {complaint.resolutionDate && (
              <p className="text-[12.5px] text-[var(--success-700)]">
                <LocalizedText>Recorded </LocalizedText>
                <span className="tnum">{complaint.resolutionDate}</span>
              </p>
            )}
          </div>
          {complaint.resolution ? (
            <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--success-700)]">
              {complaint.resolution}
            </p>
          ) : (
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--success-700)]">
              <LocalizedText>The barangay recorded the case as resolved but did not write a
              description of the work. Call the barangay office if you need the details.</LocalizedText>
            </p>
          )}
          <ResolutionActions complaintId={complaint.id} />
        </InsetNotice>
      )}

      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        <RecordSection title="Complaint details">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            {complaint.description}
          </p>
          <dl className="mt-4 grid gap-x-6 gap-y-4 border-t border-border pt-4 sm:grid-cols-2">
            <RecordField label="Date of incident" value={complaint.incidentDate} mono />
            <RecordField label="Location" value={complaint.incidentLocation} />
            <RecordField label="Submission channel" value={complaint.channel} />
            <RecordField label="Last updated" value={complaint.updatedAt} mono />
            {(complaint.persons?.length ||
              complaint.involvesOthers ||
              complaint.personsInvolved) && (
              <div className="sm:col-span-2">
                <PersonsList complaint={complaint} tone="quiet" />
              </div>
            )}
          </dl>
        </RecordSection>

        {residentHeadline && (
          <RecordSection
            title="Hearing"
            description="The barangay has called a hearing on this complaint"
          >
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <RecordField label="Date and time" value={residentHeadline.at} mono />
              <RecordField label="Venue" value={residentHeadline.where} />
            </dl>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              {nextHearing ? (
                <>
                  <LocalizedText>Scheduled for </LocalizedText>
                  <span className="tnum font-medium">{formatHearingDate(nextHearing.hearingAt)}</span>
                  <LocalizedText>. Bring the acknowledgment slip with the tracking number.
                  </LocalizedText>
                </>
              ) : (
                <LocalizedText>Bring the acknowledgment slip with the tracking number.</LocalizedText>
              )}
            </p>
          </RecordSection>
        )}

        <RecordSection
          title="Supporting evidence"
          headingId="supporting-evidence"
          description="Photos or documents you attached to this complaint"
        >
          <Evidence complaintId={complaint.id} files={complaint.evidence} />
        </RecordSection>

        <RecordSection title="Complaint timeline">
          <TimelineCaption />
          <div className="mt-4">
            <ComplaintTimeline entries={residentSafeTimeline(complaint.timeline)} />
          </div>
        </RecordSection>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
        <ButtonLink href={`/print/complaint?id=${complaint.id}`} variant="secondary" size="regular">
          <Printer size={16} aria-hidden="true" />
          <LocalizedText>Print acknowledgment</LocalizedText>
        </ButtonLink>
        <ButtonLink href="/resident" variant="ghost" size="regular">
          <LocalizedText>Back to my complaints</LocalizedText>
        </ButtonLink>
        <p className="ml-auto flex flex-wrap items-center gap-1.5 text-[13.5px] text-text-secondary">
          <LocalizedText>Need help?</LocalizedText>
          <a
            href="tel:+63776330100"
            className="touch-target-compact tnum inline-flex items-center gap-1.5 font-semibold text-brand-blue underline underline-offset-4 hover:text-primary-hover"
          >
            <Phone size={13} aria-hidden="true" />
            <LocalizedText>(077) 633-0100</LocalizedText>
          </a>
        </p>
      </div>
    </div>
  );
}
