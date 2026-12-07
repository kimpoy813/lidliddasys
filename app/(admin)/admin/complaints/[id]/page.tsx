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
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { complaintsReadFaulty, getBarangays, getComplaintById } from "@/lib/repository";
import { Evidence } from "@/components/complaint/evidence";
import { LegacyAccess } from "@/components/admin/legacy-access";
import { ComplaintActions } from "@/components/complaint/complaint-actions";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Complaint Details | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * One block of the case file.
 *
 * A case file is a stack of labelled blocks separated by rules, not a column of
 * floating cards: the heading sits on a tinted strip with the section number,
 * and the block's own border carries the divider. Reading the left edge from
 * top to bottom gives the order of the file.
 */
function Section({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-border bg-tint-25 px-4 py-2.5">
        <span className="num text-[12.5px] text-text-faint">{index}</span>
        <h2 className="text-[13px] font-semibold tracking-[-0.005em] text-text-primary">{title}</h2>
        {description && (
          <p className="w-full text-[12.5px] text-text-muted sm:w-auto">{description}</p>
        )}
      </div>
      <div className="px-4 py-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] leading-snug text-text-muted">{label}</dt>
      <dd
        className={`mt-1 text-[13.5px] leading-relaxed text-text-primary [overflow-wrap:anywhere] ${
          mono ? "num" : ""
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
  const [complaint, barangays, session] = await Promise.all([
    getComplaintById(id),
    getBarangays(),
    getSession(),
  ]);

  // "Not found" must mean the record does not exist. When the read itself
  // failed, showing 404 told the person their complaint had disappeared — the
  // office then filed it again and the register held two copies.
  if (!complaint) {
    if (complaintsReadFaulty()) {
      throw new Error("The complaint register could not be read.");
    }
    notFound();
  }

  // A barangay administrator may only open their own barangay's case. Without
  // this check the URL alone was enough to read another barangay's complainant,
  // address, and contact number.
  if (
    session?.role === "barangay_admin" &&
    session.barangayId !== complaint.barangayId
  ) {
    notFound();
  }

  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  const caseState = ["Resolved", "Closed", "Rejected"].includes(complaint.status)
    ? "Settled"
    : "Open";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link
          href="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Complaint register
        </Link>
        <ComplaintActions complaintId={complaint.id} />
      </div>

      {/* Case plate: reference, subject, controls, then the four facts that
          identify the record. The controls sit on the reference row so the
          title is never squeezed by a button group. */}
      <header className="border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="ref text-[12.5px] font-medium text-accent-700">
              {complaint.trackingNumber}
            </span>
            <StatusBadge status={complaint.status} />
            {complaint.priority === "Urgent" && (
              <span className="inline-flex items-center gap-1 bg-stamp-50 px-1.5 py-[2px] text-[12.5px] font-semibold text-[var(--stamp-700)]">
                <AlertTriangle size={11} aria-hidden="true" />
                Urgent
              </span>
            )}
          </div>
          <Link href={`/print/complaint?id=${complaint.id}`}>
            <Button variant="secondary" size="sm">
              <Printer size={14} aria-hidden="true" />
              Print record
            </Button>
          </Link>
        </div>

        <div className="px-4 py-4">
          <h1 className="max-w-[62ch] font-heading text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-text-primary">
            {complaint.title}
          </h1>
        </div>

        <dl className="grid grid-cols-2 gap-px border-t border-border-tint bg-border-tint sm:grid-cols-4">
          {[
            { dt: "Filed", dd: complaint.dateFiled, icon: Calendar, mono: true },
            { dt: "Barangay", dd: barangay?.name ?? "—", icon: MapPin, mono: false },
            { dt: "Channel", dd: complaint.channel, icon: FileText, mono: false },
            { dt: "Case state", dd: caseState, icon: null, mono: false },
          ].map((cell) => (
            <div key={cell.dt} className="bg-surface px-4 py-2.5">
              <dt className="docket-head">{cell.dt}</dt>
              <dd
                className={`mt-1 flex items-center gap-1.5 text-[13px] font-medium text-text-primary ${
                  cell.mono ? "num" : ""
                }`}
              >
                {cell.icon &&
                  (() => {
                    const Icon = cell.icon;
                    return <Icon size={12} className="shrink-0 text-text-faint" aria-hidden="true" />;
                  })()}
                {cell.dd}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <LegacyAccess complaintId={complaint.id} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* The file itself ------------------------------------------------- */}
        <div className="divide-y divide-border border border-border bg-surface">
          <Section index="01" title="What was reported">
            <p className="text-[13.5px] leading-relaxed text-text-secondary">
              {complaint.description}
            </p>
          </Section>

          <Section index="02" title="Complainant" description="Restricted to authorised staff">
            {/* A name and a phone number are short; an address is a sentence.
                An equal three-way split wrapped the address under a column
                sized for a number. */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[1.1fr_0.8fr_1.4fr]">
              <Field
                label="Name"
                value={complaint.isAnonymous ? "Anonymous" : complaint.complainantName}
              />
              <Field label="Contact" value={complaint.complainantContact} mono />
              <Field label="Address" value={complaint.complainantAddress} />
            </dl>
          </Section>

          <Section index="03" title="Where and when">
            {/* Fixed pairs: a single wrapping grid reordered the same facts
                differently depending on which fields a record happened to
                have, so two identical cases could read in two orders. */}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Date of incident" value={complaint.incidentDate} mono />
              <Field label="Category" value={complaint.category} />
              <Field label="Location" value={complaint.incidentLocation} />
              <Field label="Landmark" value={complaint.landmark ?? "—"} />
            </dl>
            {complaint.personsInvolved && (
              <div className="mt-4 border-l-2 border-l-[var(--gold-500)] bg-tint-25 px-3.5 py-3">
                <p className="text-[12.5px] font-medium text-text-muted">Persons involved</p>
                <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-text-primary">
                  {complaint.personsInvolved}
                </p>
              </div>
            )}
          </Section>

          {complaint.status === "Hearing Scheduled" && complaint.hearingAt && (
            <Section index="04" title="Hearing called" description="Both parties appear before the barangay">
              <dl className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <Field label="Date and time" value={complaint.hearingAt} mono />
                <Field label="Venue" value={complaint.hearingWhere ?? "Barangay Hall"} />
                <Field
                  label="Parties"
                  value={`Complainant${
                    complaint.personsInvolved ? ", and the persons named above" : ""
                  }`}
                />
              </dl>
              <p className="mt-3 border-t border-border-tint pt-3 text-[13px] leading-relaxed text-text-secondary">
                Record what happened at the hearing in documented actions, then set the
                outcome: Resolved if the parties agreed, In Progress if the barangay still
                has work to do.
              </p>
            </Section>
          )}

          <div id="supporting-evidence" tabIndex={-1} className="scroll-mt-6">
            <Section index="05" title="Evidence on file">
              <Evidence complaintId={complaint.id} files={complaint.evidence} />
            </Section>
          </div>

          <Section index="06" title="Documented actions" description="Work recorded against this case">
            {complaint.actions.length === 0 ? (
              <p className="text-[13px] text-text-muted">
                No actions have been documented yet. Each status change and remark is
                recorded here with who made it and when.
              </p>
            ) : (
              <ol className="space-y-3.5">
                {complaint.actions.map((action) => (
                  <li key={action.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                    <span
                      className="mt-[7px] h-[7px] w-[7px] shrink-0 rounded-[1px] bg-accent-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[13.5px] leading-relaxed text-text-primary">
                        {action.description}
                      </p>
                      <p className="mt-1 text-[12.5px] text-text-muted">
                        <span className="font-medium text-text-secondary">{action.personnel}</span>
                        <span className="mx-1.5 text-border-strong">·</span>
                        <span className="num">{action.date}</span>
                      </p>
                      {action.remarks && (
                        <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                          Remarks: {action.remarks}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section index="07" title="Outcome">
            {complaint.resolution ? (
              <div className="border border-[var(--success-200)] bg-success-50 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-[var(--success-700)]" aria-hidden="true" />
                  <p className="text-[13px] font-semibold text-[var(--success-700)]">
                    Resolved on <span className="num">{complaint.resolutionDate}</span>
                  </p>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-primary">
                  {complaint.resolution}
                </p>
              </div>
            ) : complaint.rejectionReason ? (
              <div className="border border-[var(--stamp-200)] bg-stamp-50 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0 text-[var(--stamp-600)]" aria-hidden="true" />
                  <p className="text-[13px] font-semibold text-[var(--stamp-700)]">
                    Not accepted
                  </p>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-primary">
                  {complaint.rejectionReason}
                </p>
              </div>
            ) : (
              <p className="text-[13px] text-text-muted">
                No outcome is recorded yet. It appears here once staff document the
                resolution or the reason for not accepting the case.
              </p>
            )}
          </Section>
        </div>

        {/* The register margin --------------------------------------------- */}
        <aside className="space-y-4">
          <div className="border border-border bg-surface">
            <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
              Case information
            </h2>
            <dl className="meta-list px-4 py-3">
              <div>
                <dt>Current status</dt>
                <dd>
                  <StatusBadge status={complaint.status} />
                </dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{complaint.category}</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>
                  {complaint.priority === "Urgent" ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--stamp-600)]">
                      <AlertTriangle size={13} aria-hidden="true" />
                      Urgent
                    </span>
                  ) : (
                    "Normal"
                  )}
                </dd>
              </div>
              <div>
                <dt>Barangay</dt>
                <dd>{barangay?.name}</dd>
              </div>
            </dl>
          </div>

          <div className="border border-border bg-surface">
            <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
              Important dates
            </h2>
            <dl className="meta-list px-4 py-3">
              <div>
                <dt>Date filed</dt>
                <dd className="num">{complaint.dateFiled}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd className="num">{complaint.updatedAt}</dd>
              </div>
              {complaint.resolutionDate && (
                <div>
                  <dt>Resolution date</dt>
                  <dd className="num">{complaint.resolutionDate}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="border border-border bg-surface">
            <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
              Record history
            </h2>
            <ol className="px-4 py-4">
              {complaint.timeline.map((entry, i) => {
                const latest = i === complaint.timeline.length - 1;
                return (
                  <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {!latest && (
                      <span
                        className="absolute top-3 bottom-0 left-[4px] w-px bg-border-strong"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative z-10 mt-1.5 h-[9px] w-[9px] shrink-0 rounded-[1px] border ${
                        latest
                          ? "border-[var(--stamp-600)] bg-[var(--stamp-600)]"
                          : "border-border-strong bg-surface"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold leading-snug text-text-primary">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
                        {entry.description}
                      </p>
                      <p className="num mt-1 text-[12.5px] text-text-faint">{entry.date}</p>
                      <p className="text-[12.5px] text-text-faint">
                        {entry.actor} · {entry.actorRole}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="border border-border bg-surface">
            <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
              Administrative metadata
            </h2>
            <dl className="meta-list px-4 py-3">
              <div>
                <dt>Record ID</dt>
                <dd className="num text-right text-[12.5px] [overflow-wrap:anywhere]">
                  {complaint.id}
                </dd>
              </div>
              <div>
                <dt>Encoding</dt>
                <dd className="font-normal">
                  {complaint.channel === "Walk-in" ? "Barangay encoded" : "Resident submitted"}
                </dd>
              </div>
              <div>
                <dt>Confidentiality</dt>
                <dd className="font-normal">Restricted</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
