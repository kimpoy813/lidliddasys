import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  MapPin,
  Calendar,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { PersonsList } from "@/components/complaint/persons-list";
import { Marker } from "@/components/ui/page";
import { complaintsReadFaulty, getBarangays, getComplaintById } from "@/lib/repository";
import { getHearingsForComplaint } from "@/lib/hearings";
import { HearingPanel } from "@/components/complaint/hearing-panel";
import { Evidence } from "@/components/complaint/evidence";
import { LegacyAccess } from "@/components/admin/legacy-access";
import { ComplaintActions } from "@/components/complaint/complaint-actions";
import { DeleteComplaint } from "@/components/admin/delete-complaint";
import { currentSessionHash, getSession } from "@/lib/session-server";
import { hasGrant } from "@/lib/complaint-access";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};


export const dynamic = "force-dynamic";

/**
 * One block of the case file.
 *
 * The sections had vertical padding only, inside a card with no horizontal
 * padding of its own, so every heading, label and value was flush against the
 * card's left rule and every divider ran edge to edge underneath text that had
 * no gutter. The padding now lives on the section, which is where the divider
 * is drawn, so the rule and the text start in the same place on every block.
 */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="px-5 py-5">
      <h2 className="text-[15px] font-semibold leading-snug text-text-primary"><LocalizedText>{title}</LocalizedText></h2>
      {description && (
        <p className="mt-0.5 text-[14px] leading-relaxed text-text-muted"><LocalizedText>{description}</LocalizedText></p>
      )}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] font-medium leading-snug text-text-muted">
        <LocalizedText>{label}</LocalizedText>
      </dt>
      <dd
        className={`mt-1 text-[14px] leading-relaxed text-text-primary [overflow-wrap:anywhere] ${
          mono ? "tnum" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

export default async function ComplaintDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [complaint, barangays, session, hearings] = await Promise.all([
    getComplaintById(id),
    getBarangays(),
    getSession(),
    getHearingsForComplaint(id),
  ]);

  // "Not found" must mean the record does not exist. When the read itself
  // failed, showing 404 told the person their complaint had disappeared — the
  // record was there, the query was not answering. Fail loudly instead, so the
  // error boundary reports a storage fault rather than a missing page.
  if (!complaint && complaintsReadFaulty()) {
    throw new Error(
      "The complaint records could not be read. Check /api/health and the database connection."
    );
  }
  if (!complaint) notFound();

  // Spec §5: no individual complaint may be viewed without its tracking
  // number, for any role. The role and barangay checks below are still made —
  // they decide *which* complaints a person is allowed to verify — but they are
  // not sufficient, so a live grant is required before a single field renders.
  //
  // A session without a grant is sent to the verification page rather than told
  // "not found": the complaint may well exist, and the person may well be
  // entitled to it. Sending them to verify is both honest and the only way
  // through.
  const sessionHash = await currentSessionHash();
  const verified =
    session && sessionHash ? await hasGrant(sessionHash, complaint.id) : false;
  if (!verified) {
    redirect(`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${id}`)}`);
  }

  // A barangay administrator's workspace is one barangay. The register and the
  // API already enforced that; this page did not, so guessing a complaint id in
  // the URL showed another barangay's complainant, address, and contact number.
  if (
    session?.role === "barangay_admin" &&
    session.barangayId !== complaint.barangayId
  ) {
    notFound();
  }

  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  /**
   * Whether this record may be deleted, decided here so the button only appears
   * where the API would actually allow it.
   *
   * The API is still the authority — it re-checks all of this — but a control
   * that is offered and then refused teaches people the system is unreliable.
   * A complaint an office has worked on keeps its history.
   *
   * Settled records are excluded separately, and `Resolved` covers the legacy
   * `Closed`, `Rejected` and `Reopened` values through `normalizeStatus` — the
   * stored status is no longer in the four-stage model, so it cannot be
   * compared against `"Closed"` here. A filed-and-forgotten record is deletable;
   * one the office has concluded is the record of what happened.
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

  return (
    <div className="space-y-5">
      <Link
        href="/admin/complaints"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to complaint records
      </LocalizedText></Link>

      {/*
        Case header, read in the order a person needs it: what case this is, what
        it is about, what can be done to it, then when and where it was filed.
        The controls sit on the title's row and are centred against it, so the
        three buttons line up with the heading instead of floating against a
        three-line text column.
      */}
      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="px-5 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="tnum text-[14px] font-semibold text-brand-blue">
              {complaint.trackingNumber}
            </span>
            <StatusBadge status={complaint.status} />
            {complaint.priority === "Urgent" && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3F2] px-2 py-[3px] text-[12.5px] font-medium text-brand-red">
                <AlertTriangle size={12} aria-hidden="true" />
                <LocalizedText>Urgent
              </LocalizedText></span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h1 className="min-w-0 font-heading text-[20px] font-bold leading-snug tracking-tight text-text-primary">
              {complaint.title}
            </h1>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <ComplaintActions complaintId={complaint.id} />
              {canDelete && (
                <DeleteComplaint
                  complaintId={complaint.id}
                  trackingNumber={complaint.trackingNumber}
                />
              )}
              <Link href={`/print/complaint?id=${complaint.id}`}>
                <Button variant="secondary" size="sm">
                  <Printer size={14} aria-hidden="true" />
                  <LocalizedText>Print record
                </LocalizedText></Button>
              </Link>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-text-secondary">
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
              <LocalizedText>{complaint.channel}</LocalizedText> <LocalizedText>submission
            </LocalizedText></span>
          </div>
        </div>
      </div>

      <LegacyAccess complaintId={complaint.id} />
      <div className="grid xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Left content area */}
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs divide-y divide-border">
          <Section title="Complaint description">
            <p className="text-[14px] leading-relaxed text-text-secondary">
              {complaint.description}
            </p>
          </Section>

          <Section title="Complainant information" description="Visible to authorized personnel only">
            {/* Name, contact and address are not equal-width facts: a name and
                a phone number are short, an address is a sentence. An equal
                three-way split left the address wrapping under a column sized
                for a number. */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[1.1fr_0.8fr_1.4fr]">
              <Field
                label="Name"
                value={complaint.isAnonymous ? <LocalizedText>Anonymous</LocalizedText> : complaint.complainantName}
              />
              <Field label="Contact" value={complaint.complainantContact} mono />
              <Field label="Address" value={complaint.complainantAddress} />
            </dl>
          </Section>

          <Section title="Incident information">
            {/*
              Fixed pairs. A single wrapping grid put Landmark beside Location
              and Category under them depending on which fields a record had,
              so two records with the same facts could read in two different
              orders. Pairing them means the eye always travels the same way.
            */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Date of incident" value={complaint.incidentDate} mono />
              <Field label="Category" value={complaint.category} />
              <Field label="Location" value={complaint.incidentLocation} />
              <Field label="Landmark" value={complaint.landmark ?? "—"} />
            </dl>
            {/*
              Its own block, not another cell in the grid above: these are
              people, and an investigation starts by reading this list. Left
              out entirely when nobody was named, rather than printing "None
              provided" on every street-lighting record.
            */}
            {(complaint.persons?.length || complaint.involvesOthers || complaint.personsInvolved) && (
              <div className="mt-4 rounded-md border border-border bg-[#F9FAFB] px-4 py-3">
                <PersonsList complaint={complaint} tone="quiet" />
              </div>
            )}
          </Section>

          {/*
            The hearing is the only stage where the office is waiting on other
            people rather than working, so it gets its own block instead of a
            line in the case sidebar. The date is the thing both parties need;
            it should not be something a clerk reads out of a timeline entry.
          */}
          {/*
            Hearings (spec §7). A real list rather than the single "date called"
            line this page used to print: the barangay often needs a second
            sitting, and a cancelled hearing must stay visible as cancelled
            instead of being erased.
          */}
          <Section
            title="Hearings"
            description="Scheduled sittings of this case, and what came of them"
          >
            <HearingPanel complaintId={complaint.id} hearings={hearings} />
          </Section>

          <div id="supporting-evidence" tabIndex={-1} className="scroll-mt-6">
            <Section title="Evidence attachments" description="Files related to this complaint">
              <Evidence complaintId={complaint.id} files={complaint.evidence} />
            </Section>
          </div>

          <Section title="Documented actions" description="Work recorded against this complaint">
            {complaint.actions.length === 0 ? (
              <p className="text-[14px] text-text-muted">
                <LocalizedText>No actions have been documented yet.
              </LocalizedText></p>
            ) : (
              <ul className="space-y-4">
                {complaint.actions.map((action) => (
                  <li key={action.id} className="flex gap-3">
                    <Marker>
                      <span className="h-2 w-2 rounded-full bg-brand-blue" aria-hidden="true" />
                    </Marker>
                    <div>
                      <p className="text-[14px] text-text-primary leading-relaxed">
                        {action.description}
                      </p>
                      <p className="mt-1 text-[13px] text-text-muted">
                        <span className="font-medium text-text-secondary">{action.personnel}</span>
                        <span className="mx-1.5"><LocalizedText>·</LocalizedText></span>
                        <span className="tnum">{action.date}</span>
                      </p>
                      {action.remarks && (
                        <p className="mt-1 text-[13px] text-text-secondary">
                          <LocalizedText>Remarks: </LocalizedText>{action.remarks}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Resolution details">
            {complaint.resolution ? (
              <div className="rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-brand-green" aria-hidden="true" />
                  <p className="text-[14px] font-semibold text-brand-green">
                    <LocalizedText>Resolved on </LocalizedText><span className="tnum">{complaint.resolutionDate}</span>
                  </p>
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#067647]">
                  {complaint.resolution}
                </p>
              </div>
            ) : complaint.rejectionReason ? (
              <div className="rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={17} className="text-brand-red" aria-hidden="true" />
                  <p className="text-[14px] font-semibold text-brand-red">
                    <LocalizedText>Complaint rejected
                  </LocalizedText></p>
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#912018]">
                  {complaint.rejectionReason}
                </p>
              </div>
            ) : (
              <p className="text-[14px] text-text-muted">
                <LocalizedText>This complaint has not been resolved yet. Resolution details will
                appear here once documented.
              </LocalizedText></p>
            )}
          </Section>
        </div>

        {/* Right content area: metadata and timeline */}
        <div className="space-y-5">
          {/*
            The sidebar cards carried no padding at all, so their headings sat on
            the card's top-left corner and every label touched the left border.
            They now use the same 20px gutter as the case-file sections beside
            them and one heading size across all four cards, so the two columns
            share a left edge and a rhythm instead of each card inventing one.
          */}
          {/*
            No sticky positioning here. This card was pinned to the top of the
            viewport while the two cards under it kept scrolling, so the timeline
            slid underneath and its first entries printed straight over the last
            fields of this card. A card only behaves when the whole column is one
            scrolling surface; the sidebar is short enough that pinning it bought
            nothing but that collision.
          */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
            <h2 className="px-5 pt-4 text-[15px] font-semibold leading-snug text-text-primary">
              <LocalizedText>Case information
            </LocalizedText></h2>
            <dl className="mt-3.5 space-y-4 px-5 pb-4">
              <Field label="Current status" value={<StatusBadge status={complaint.status} />} />
              <Field label="Category" value={complaint.category} />
              <Field label="Submission channel" value={complaint.channel} />
              <Field
                label="Priority"
                value={
                  complaint.priority === "Urgent" ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand-red">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <LocalizedText>Urgent
                    </LocalizedText></span>
                  ) : (
                    <LocalizedText>Normal</LocalizedText>
                  )
                }
              />
              <Field
                label="Case stage"
                value={
                  ["Resolved", "Closed", "Rejected"].includes(complaint.status) ? (
                    <LocalizedText>Closed</LocalizedText>
                  ) : (
                    <LocalizedText>Open</LocalizedText>
                  )
                }
              />
              <Field label="Barangay" value={barangay?.name} />
            </dl>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="px-5 pt-4 text-[15px] font-semibold leading-snug text-text-primary">
              <LocalizedText>Important dates
            </LocalizedText></h2>
            <dl className="mt-3.5 space-y-3.5 px-5 pb-4">
              <Field label="Date filed" value={complaint.dateFiled} mono />
              <Field label="Last updated" value={complaint.updatedAt} mono />
              {complaint.resolutionDate && (
                <Field label="Resolution date" value={complaint.resolutionDate} mono />
              )}
            </dl>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="px-5 pt-4 text-[15px] font-semibold leading-snug text-text-primary">
              <LocalizedText>Complaint timeline
            </LocalizedText></h2>
            <ol className="mt-3.5 space-y-0 px-5 pb-4">
              {complaint.timeline.map((entry, i) => (
                <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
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
                  >
                    {/* The current stage keeps a slow halo. Only the newest
                        entry gets it, so the timeline reads as "here, now". */}
                    {i === complaint.timeline.length - 1 && (
                      <span className="stage-halo absolute inset-0 rounded-full" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-text-primary leading-snug">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 text-[14px] text-text-secondary leading-relaxed">
                      {entry.description}
                    </p>
                    <p className="mt-1 tnum text-[12.5px] text-text-muted">
                      {entry.date}
                    </p>
                    <p className="text-[12.5px] text-text-muted">
                      {entry.actor} <LocalizedText>· </LocalizedText><LocalizedText>{entry.actorRole}</LocalizedText>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="px-5 pt-4 text-[15px] font-semibold leading-snug text-text-primary">
              <LocalizedText>Administrative metadata
            </LocalizedText></h2>
            <dl className="mt-3.5 space-y-3 px-5 pb-4 text-[13px]">
              <div className="flex justify-between gap-3 border-b border-[#F2F4F7] pb-2">
                <dt className="text-text-muted"><LocalizedText>Record ID</LocalizedText></dt>
                <dd className="tnum min-w-0 text-right text-text-secondary [overflow-wrap:anywhere]">
                  {complaint.id}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#F2F4F7] pb-2">
                <dt className="text-text-muted"><LocalizedText>Encoding</LocalizedText></dt>
                <dd className="text-text-secondary">
                  <LocalizedText>{complaint.channel === "Walk-in" ? "Barangay encoded" : "Resident submitted"}</LocalizedText>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted"><LocalizedText>Confidentiality</LocalizedText></dt>
                <dd className="text-text-secondary"><LocalizedText>Restricted</LocalizedText></dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}