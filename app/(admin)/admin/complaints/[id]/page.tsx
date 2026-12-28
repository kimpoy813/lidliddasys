import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  MapPin,
  Calendar,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import {
  InsetNotice,
  RecordCard,
  RecordFactRow,
  RecordField,
  RecordHeader,
  RecordSection,
} from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/status-badge";
import { PersonsList } from "@/components/complaint/persons-list";
import { StatusJourney } from "@/components/complaint/status-journey";
import { Marker } from "@/components/ui/page";
import { complaintsReadFaulty, getBarangays, getComplaintById } from "@/lib/repository";
import { getHearingsForComplaint } from "@/lib/hearings";
import { formatHearingDate } from "@/lib/hearing-format";
import { HearingPanel } from "@/components/complaint/hearing-panel";
import { Evidence } from "@/components/complaint/evidence";
import { LegacyAccess } from "@/components/admin/legacy-access";
import { ComplaintActions } from "@/components/complaint/complaint-actions";
import { ComplaintTimeline, TimelineCaption } from "@/components/complaint/timeline";
import { DeleteComplaint } from "@/components/admin/delete-complaint";
import { getSession } from "@/lib/session-server";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KpCasePanel } from "@/components/kp/kp-case-panel";
import { ReferralPanel } from "@/components/kp/referral-panel";
import { IdrCasePanel } from "@/components/kp/idr-case-panel";
import { getKpCaseForComplaint, getKpScreeningForComplaint, getKpHolidays, getReferralsForComplaint, getIdrCaseForComplaint } from "@/lib/kp-repository";
import { referralClientTypeForChannel } from "@/lib/referrals";
import { deadlinesForKpCase } from "@/lib/kp-case-deadlines";
import { isAllowed } from "@/lib/config";

export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ComplaintDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role === "resident") notFound();

  const complaint = await getComplaintById(id);

  // "Not found" must mean the record does not exist. When the read itself
  // failed, show a storage fault rather than a missing page.
  if (!complaint && complaintsReadFaulty()) {
    throw new Error(
      "The complaint records could not be read. Check /api/health and the database connection."
    );
  }
  if (!complaint) notFound();

  // The account's role is the access boundary for staff. Check the barangay
  // before loading hearing notes or rendering any complaint details.
  if (
    session.role === "barangay_admin" &&
    session.barangayId !== complaint.barangayId
  ) {
    notFound();
  }

  const [barangays, hearings] = await Promise.all([
    getBarangays(),
    getHearingsForComplaint(id),
  ]);
  const barangay = barangays.find((b) => b.id === complaint.barangayId);
  const [kpCase, kpScreening, kpHolidays, referrals, idrCase, canManageKp, canManageReferrals, canManageIdr] = await Promise.all([
    getKpCaseForComplaint(id),
    getKpScreeningForComplaint(id),
    getKpHolidays(complaint.barangayId),
    getReferralsForComplaint(id),
    getIdrCaseForComplaint(id),
    isAllowed(session.role, "manage_kp_cases"),
    isAllowed(session.role, "manage_referrals"),
    isAllowed(session.role, "manage_idr"),
  ]);
  const deadlines = kpCase ? deadlinesForKpCase(kpCase, hearings, kpHolidays) : [];

  /**
   * Whether this record may be deleted, decided here so the button only appears
   * where the API would actually allow it.
   *
   * The API is still the authority — it re-checks all of this — but a control
   * that is offered and then refused teaches people the system is unreliable.
   * A complaint an office has worked on keeps its history.
   */
  const workedOn =
    Boolean(complaint.hearingAt) ||
    complaint.actions.length > 0 ||
    complaint.evidence.length > 0;
  const canDelete =
    session?.role === "super_admin" &&
    !["Resolved", "Closed", "Rejected"].includes(complaint.status) &&
    !complaint.hearingAt &&
    !workedOn;

  const resolved = ["Resolved", "Closed"].includes(complaint.status);
  const nextHearing = hearings.find(
    (h) => h.status === "Scheduled" || h.status === "Rescheduled"
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/complaints"
        className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to complaint records</LocalizedText>
      </Link>

      {/* Case header: what case this is, what it is about, what can be done to
          it, then when and where it was filed. The controls sit on the title's
          row so they line up with the heading instead of floating beside a
          three-line text column. */}
      <RecordHeader>
        <div className="px-5 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="tnum text-[14px] font-semibold text-brand-blue">
              {complaint.trackingNumber}
            </span>
            <StatusBadge status={complaint.status} />
            {complaint.priority === "Urgent" && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--danger-50)] px-2 py-[3px] text-[12.5px] font-medium text-brand-red">
                <AlertTriangle size={12} aria-hidden="true" />
                <LocalizedText>Urgent</LocalizedText>
              </span>
            )}
            {/* Stage journey inline with the identity row: a case worker
                should see where the record sits in the four-stage life cycle
                without reading down into the sidebar. */}
            <StatusJourney status={complaint.status} className="ml-1 max-w-[220px] flex-1 basis-32" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandGraphicIcon name="case-records" size={25} />
              <Heading as="h1" variant="record">
                {complaint.title}
              </Heading>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <ComplaintActions complaintId={complaint.id} />
              {canDelete && (
                <DeleteComplaint
                  complaintId={complaint.id}
                  trackingNumber={complaint.trackingNumber}
                />
              )}
              <ButtonLink href={`/print/complaint?id=${complaint.id}`} variant="secondary" size="sm">
                <Printer size={14} aria-hidden="true" />
                <LocalizedText>Print record</LocalizedText>
              </ButtonLink>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-text-secondary">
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
              <LocalizedText>{complaint.channel}</LocalizedText>{" "}
              <LocalizedText>submission</LocalizedText>
            </span>
          </div>
        </div>
      </RecordHeader>

      <LegacyAccess complaintId={complaint.id} />

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        {/* Case file */}
        <div className="case-record-surface divide-y divide-border overflow-hidden">
          <RecordSection title="Complaint description">
            <p className="text-[14px] leading-relaxed text-text-secondary">
              {complaint.description}
            </p>
          </RecordSection>

          <RecordSection
            title="Complainant information"
            description="Visible to authorized personnel only"
          >
            {/* Name, contact and address are not equal-width facts: a name and a
                phone number are short, an address is a sentence. */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[1.1fr_0.8fr_1.4fr]">
              <RecordField
                label="Name"
                value={
                  complaint.isAnonymous ? (
                    <LocalizedText>Anonymous</LocalizedText>
                  ) : (
                    complaint.complainantName
                  )
                }
              />
              <RecordField label="Contact" value={complaint.complainantContact} mono />
              <RecordField label="Address" value={complaint.complainantAddress} />
            </dl>
          </RecordSection>

          <RecordSection title="Incident information">
            {/* Fixed pairs, so two records with the same facts read in the same
                order. */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <RecordField label="Date of incident" value={complaint.incidentDate} mono />
              <RecordField label="Category" value={complaint.category} />
              <RecordField label="Location" value={complaint.incidentLocation} />
              <RecordField label="Landmark" value={complaint.landmark ?? "—"} />
            </dl>
            {(complaint.persons?.length ||
              complaint.involvesOthers ||
              complaint.personsInvolved) && (
              <div className="mt-4 rounded-md border border-border bg-[var(--gray-50)] px-4 py-3">
                <PersonsList complaint={complaint} tone="quiet" />
              </div>
            )}
          </RecordSection>

          {/* Hearings (spec §7): a real list rather than one "date called"
              line, because a barangay often needs a second sitting and a
              cancelled hearing must stay visible as cancelled. */}
          <RecordSection
            title="Hearings"
            description="Scheduled sittings of this case, and what came of them"
          >
            <HearingPanel complaintId={complaint.id} hearings={hearings} />
          </RecordSection>

          <RecordSection
            title="KP case"
            description="Screening, stage events, and advisory dates are separate from the complaint status"
          >
            <KpCasePanel
              complaintId={complaint.id}
              initialCase={kpCase}
              initialScreening={kpScreening}
              holidays={kpHolidays}
              deadlines={deadlines}
              hearings={hearings}
              persons={complaint.persons ?? []}
              canManage={canManageKp}
            />
          </RecordSection>

          <RecordSection title="IDR case" description="Community hearing terms and elder-attested records">
            <IdrCasePanel key={idrCase?.id ?? "new"} complaintId={complaint.id} initialCase={idrCase} hearings={hearings} canManage={canManageIdr} />
          </RecordSection>

          <RecordSection title="Referrals" description="Destination, release, response, and follow-up records">
            <ReferralPanel
              complaintId={complaint.id}
              trackingNumber={complaint.trackingNumber}
              initialReferrals={referrals}
              holidays={kpHolidays}
              canManage={canManageReferrals}
              defaultClientType={referralClientTypeForChannel(complaint.channel)}
            />
          </RecordSection>

          <RecordSection
            title="Evidence attachments"
            description="Files related to this complaint"
            headingId="supporting-evidence"
          >
            <Evidence complaintId={complaint.id} files={complaint.evidence} />
          </RecordSection>

          <RecordSection
            title="Documented actions"
            description="Work recorded against this complaint"
          >
            {complaint.actions.length === 0 ? (
              <p className="text-[14px] text-text-muted">
                <LocalizedText>No actions have been documented yet.</LocalizedText>
              </p>
            ) : (
              <ul className="space-y-4">
                {complaint.actions.map((action) => (
                  <li key={action.id} className="flex gap-3">
                    <Marker>
                      <span className="h-2 w-2 rounded-full bg-brand-blue" aria-hidden="true" />
                    </Marker>
                    <div>
                      <p className="text-[14px] leading-relaxed text-text-primary">
                        {action.description}
                      </p>
                      <p className="mt-1 text-[13px] text-text-muted">
                        <span className="font-medium text-text-secondary">{action.personnel}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tnum">{action.date}</span>
                      </p>
                      {action.remarks && (
                        <p className="mt-1 text-[13px] text-text-secondary">
                          <LocalizedText>Remarks: </LocalizedText>
                          {action.remarks}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </RecordSection>

          <RecordSection title="Resolution details">
            {complaint.resolution ? (
              <InsetNotice tone="success" className="px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-brand-green">
                    <CheckCircle2 size={17} aria-hidden="true" />
                    <LocalizedText>Resolved on </LocalizedText>
                    <span className="tnum">{complaint.resolutionDate ?? complaint.updatedAt}</span>
                  </p>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--success-700)]">
                  {complaint.resolution}
                </p>
              </InsetNotice>
            ) : complaint.rejectionReason ? (
              <InsetNotice tone="danger" className="px-4 py-3.5">
                <p className="flex items-center gap-2 text-[14px] font-semibold text-brand-red">
                  <AlertTriangle size={17} aria-hidden="true" />
                  <LocalizedText>Complaint not accepted</LocalizedText>
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--danger-700)]">
                  {complaint.rejectionReason}
                </p>
              </InsetNotice>
            ) : resolved ? (
              <InsetNotice tone="warning" className="px-4 py-3.5">
                <p className="flex items-center gap-2 text-[14px] font-semibold text-[var(--warning-700)]">
                  <AlertTriangle size={17} aria-hidden="true" />
                  <LocalizedText>No resolution note is recorded</LocalizedText>
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--warning-700)]">
                  <LocalizedText>This case is closed without an account of the work, so the
                  complainant has nothing to read. Update the case to record what was
                  done.</LocalizedText>
                </p>
              </InsetNotice>
            ) : (
              <p className="text-[14px] text-text-muted">
                <LocalizedText>Not resolved yet. When the work is done, update the case to
                Resolved and describe what was done — that note is what the complainant
                reads.</LocalizedText>
              </p>
            )}
          </RecordSection>
        </div>

        {/* Case sidebar. Sticky on wide screens: a case file can run long, and
            the facts a reviewer checks against (status, dates, timeline) stay
            in view instead of scrolling away. The offset clears the 64px
            sticky header plus breathing room, so the panel never parks under
            it. */}
        <div className="space-y-5 xl:sticky xl:top-24">
          <RecordCard title="Case information">
            <dl>
              <RecordFactRow label="Current status" value={<StatusBadge status={complaint.status} />} />
              <RecordFactRow label="Category" value={complaint.category} />
              <RecordFactRow label="Submission channel" value={complaint.channel} />
              <RecordFactRow
                label="Priority"
                value={
                  complaint.priority === "Urgent" ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand-red">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <LocalizedText>Urgent</LocalizedText>
                    </span>
                  ) : (
                    <LocalizedText>Normal</LocalizedText>
                  )
                }
              />
              <RecordFactRow
                label="Case stage"
                value={
                  resolved ? <LocalizedText>Closed</LocalizedText> : <LocalizedText>Open</LocalizedText>
                }
              />
              <RecordFactRow label="Barangay" value={barangay?.name} />
            </dl>
          </RecordCard>

          <RecordCard title="Important dates">
            <dl>
              <RecordFactRow label="Date filed" value={complaint.dateFiled} mono />
              <RecordFactRow label="Last updated" value={complaint.updatedAt} mono />
              {nextHearing && (
                <RecordFactRow
                  label="Next hearing"
                  value={formatHearingDate(nextHearing.hearingAt)}
                />
              )}
              {complaint.resolutionDate && (
                <RecordFactRow label="Resolution date" value={complaint.resolutionDate} mono />
              )}
            </dl>
          </RecordCard>

          <RecordCard title="Complaint timeline">
            <TimelineCaption showActor />
            <div className="mt-3.5">
              <ComplaintTimeline entries={complaint.timeline} showActor />
            </div>
          </RecordCard>

          <RecordCard title="Administrative metadata">
            <dl>
              <RecordFactRow label="Record ID" value={complaint.id} mono />
              <RecordFactRow
                label="Encoding"
                value={
                  <LocalizedText>
                    {complaint.channel === "Walk-in" ? "Barangay encoded" : "Resident submitted"}
                  </LocalizedText>
                }
              />
              <RecordFactRow label="Confidentiality" value={<LocalizedText>Restricted</LocalizedText>} />
            </dl>
          </RecordCard>
        </div>
      </div>
    </div>
  );
}
