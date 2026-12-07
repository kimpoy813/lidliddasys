import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Paperclip,
  MapPin,
  Calendar,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Marker } from "@/components/ui/page";
import {
  complaintsReadFaulty,
  getBarangays,
  getComplaintById,
  getPersonnel as getPersonnelList,
} from "@/lib/repository";
import { ComplaintActions } from "@/components/complaint/complaint-actions";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};


export const dynamic = "force-dynamic";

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
    <section className="py-5 first:pt-0">
      <h2 className="text-[15px] font-semibold text-text-primary">{title}</h2>
      {description && <p className="mt-0.5 text-[13px] text-text-muted">{description}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[12.5px] font-medium text-text-muted">
        {label}
      </dt>
      <dd className={`mt-1 text-[14px] text-text-primary ${mono ? "tnum" : ""}`}>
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
  const [complaint, personnelList, barangays, session] = await Promise.all([
    getComplaintById(id),
    getPersonnelList(),
    getBarangays(),
    getSession(),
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
  const assigned = personnelList.find(
    (p) => p.id === complaint.assignedPersonnelId
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/complaints"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to complaint records
      </Link>

      {/* Case header */}
      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="tnum text-[14px] font-semibold text-brand-blue">
                {complaint.trackingNumber}
              </span>
              <StatusBadge status={complaint.status} />
              {complaint.priority === "Urgent" && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3F2] px-2 py-[3px] text-[12.5px] font-medium text-brand-red">
                  <AlertTriangle size={12} aria-hidden="true" />
                  Urgent
                </span>
              )}
            </div>
            <h1 className="mt-2 font-heading text-[20px] font-bold tracking-tight text-text-primary leading-snug">
              {complaint.title}
            </h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-text-secondary">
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
                {complaint.channel} submission
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-start gap-2 shrink-0">
            <ComplaintActions complaintId={complaint.id} personnel={personnelList} />
            <Link href={`/print/complaint?id=${complaint.id}`}>
              <Button variant="secondary" size="sm">
                <Printer size={14} aria-hidden="true" />
                Print record
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Left content area */}
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs divide-y divide-border">
          <Section title="Complaint description">
            <p className="text-[14px] leading-relaxed text-text-secondary">
              {complaint.description}
            </p>
          </Section>

          <Section title="Complainant information" description="Visible to authorized personnel only">
            <dl className="grid sm:grid-cols-3 gap-4">
              <Field label="Name" value={complaint.isAnonymous ? "Anonymous" : complaint.complainantName} />
              <Field label="Contact" value={complaint.complainantContact} />
              <Field label="Address" value={complaint.complainantAddress} />
            </dl>
          </Section>

          <Section title="Incident information">
            <dl className="grid sm:grid-cols-2 gap-4">
              <Field label="Date of incident" value={complaint.incidentDate} mono />
              <Field label="Location" value={complaint.incidentLocation} />
              {complaint.landmark && <Field label="Landmark" value={complaint.landmark} />}
              <Field label="Category" value={complaint.category} />
            </dl>
            {/*
              Its own block, not another cell in the grid above: these are
              people, and an investigation starts by reading this list. Left
              out entirely when nobody was named, rather than printing "None
              provided" on every street-lighting record.
            */}
            {complaint.personsInvolved && (
              <div className="mt-4 rounded-md border border-border bg-[#F9FAFB] px-4 py-3">
                <p className="text-[12.5px] font-medium text-text-muted">
                  Persons involved
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-text-primary">
                  {complaint.personsInvolved}
                </p>
              </div>
            )}
          </Section>

          {/*
            The hearing is the only stage where the office is waiting on other
            people rather than working, so it gets its own block instead of a
            line in the case sidebar. The date is the thing both parties need;
            it should not be something a clerk reads out of a timeline entry.
          */}
          {complaint.status === "Hearing Scheduled" && complaint.hearingAt && (
            <Section
              title="Hearing called"
              description="Both parties are asked to appear before the barangay"
            >
              <div className="rounded-md border border-[var(--tint-300)] bg-tint-25 px-4 py-3.5">
                <dl className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
                  <Field label="Date and time" value={complaint.hearingAt} mono />
                  <Field label="Venue" value={complaint.hearingWhere ?? "Barangay Hall"} />
                  <div>
                    <dt className="text-[12.5px] font-medium text-text-muted">
                      Parties
                    </dt>
                    <dd className="mt-1 text-[14px] text-text-primary">
                      Complainant
                      {complaint.personsInvolved ? ", and the persons named above" : ""}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 border-t border-border-tint pt-3 text-[14px] leading-relaxed text-text-secondary">
                  Record what happened at the hearing in Documented actions, then
                  set the outcome: Resolved if the parties agreed, or In Progress
                  if the barangay has to act on the settlement.
                </p>
              </div>
            </Section>
          )}

          <Section title="Evidence attachments" description="Files submitted with the complaint">
            {complaint.evidence.length === 0 ? (
              <p className="text-[14px] text-text-muted">
                No supporting evidence was attached to this complaint.
              </p>
            ) : (
              <ul className="space-y-2">
                {complaint.evidence.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-[#F9FAFB] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Paperclip size={15} className="text-text-muted shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-text-primary truncate">
                          {file.name}
                        </p>
                        <p className="tnum text-[12.5px] text-text-muted">
                          {file.size} · Uploaded {file.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline shrink-0"
                    >
                      <Download size={13} aria-hidden="true" />
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Documented actions" description="Actions recorded by assigned personnel">
            {complaint.actions.length === 0 ? (
              <p className="text-[14px] text-text-muted">
                No actions have been documented yet.
              </p>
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
                        <span className="mx-1.5">·</span>
                        <span className="tnum">{action.date}</span>
                      </p>
                      {action.remarks && (
                        <p className="mt-1 text-[13px] text-text-secondary">
                          Remarks: {action.remarks}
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
                    Resolved on <span className="tnum">{complaint.resolutionDate}</span>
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
                    Complaint rejected
                  </p>
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#912018]">
                  {complaint.rejectionReason}
                </p>
              </div>
            ) : (
              <p className="text-[14px] text-text-muted">
                This complaint has not been resolved yet. Resolution details will
                appear here once documented.
              </p>
            )}
          </Section>
        </div>

        {/* Right content area: metadata and timeline */}
        <div className="space-y-5">
          <div className="xl:sticky xl:top-20 overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Case information
            </h2>
            <dl className="mt-4 space-y-4">
              <Field label="Current status" value={<StatusBadge status={complaint.status} />} />
              <Field
                label="Assigned personnel"
                value={
                  assigned ? (
                    <span>
                      {assigned.name}
                      <span className="block text-[13px] text-text-muted mt-0.5">
                        {assigned.role}
                      </span>
                    </span>
                  ) : (
                    <span className="text-text-muted">Unassigned</span>
                  )
                }
              />
              <Field label="Category" value={complaint.category} />
              <Field label="Submission channel" value={complaint.channel} />
              <Field
                label="Priority"
                value={
                  complaint.priority === "Urgent" ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand-red">
                      <AlertTriangle size={14} aria-hidden="true" />
                      Urgent
                    </span>
                  ) : (
                    "Normal"
                  )
                }
              />
              <Field
                label="Case stage"
                value={
                  ["Resolved", "Closed", "Rejected"].includes(complaint.status)
                    ? "Closed"
                    : "Open"
                }
              />
              <Field label="Barangay" value={barangay?.name} />
            </dl>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Important dates
            </h2>
            <dl className="mt-4 space-y-3.5">
              <Field label="Date filed" value={complaint.dateFiled} mono />
              <Field label="Last updated" value={complaint.updatedAt} mono />
              {complaint.resolutionDate && (
                <Field label="Resolution date" value={complaint.resolutionDate} mono />
              )}
            </dl>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Complaint timeline
            </h2>
            <ol className="mt-4 space-y-0">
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
                      {entry.actor} · {entry.actorRole}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <h2 className="text-[14px] font-semibold text-text-primary">
              Administrative metadata
            </h2>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex justify-between gap-3 border-b border-[#F2F4F7] pb-2">
                <dt className="text-text-muted">Record ID</dt>
                <dd className="tnum text-text-secondary">{complaint.id}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#F2F4F7] pb-2">
                <dt className="text-text-muted">Encoding</dt>
                <dd className="text-text-secondary">
                  {complaint.channel === "Walk-in" ? "Barangay encoded" : "Resident submitted"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">Confidentiality</dt>
                <dd className="text-text-secondary">Restricted</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}