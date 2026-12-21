import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarClock, FileText, Users } from "lucide-react";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { RecordFactRow, RecordHeader, RecordSection } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KpCasePanel } from "@/components/kp/kp-case-panel";
import { KpFormLinks } from "@/components/kp/kp-form-links";
import { getSession } from "@/lib/session-server";
import { getBarangays, getComplaintById } from "@/lib/repository";
import { getHearingsForComplaint } from "@/lib/hearings";
import { getKpCaseById, getKpHolidays, getKpScreeningForComplaint } from "@/lib/kp-repository";
import { deadlinesForKpCase } from "@/lib/kp-case-deadlines";
import { isAllowed } from "@/lib/config";

export const metadata: Metadata = { title: "KP Case | BaraAction" };
export const dynamic = "force-dynamic";

export default async function KpCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/kp");
  if (session.role === "resident") redirect("/resident");
  const kpCase = await getKpCaseById(id);
  if (!kpCase) notFound();
  const complaint = await getComplaintById(kpCase.complaintId);
  if (!complaint || (session.role === "barangay_admin" && session.barangayId !== complaint.barangayId)) notFound();
  const [hearings, holidays, screening, barangays, canManage] = await Promise.all([
    getHearingsForComplaint(complaint.id),
    getKpHolidays(complaint.barangayId),
    getKpScreeningForComplaint(complaint.id),
    getBarangays(),
    isAllowed(session.role, "manage_kp_cases"),
  ]);
  const deadlines = deadlinesForKpCase(kpCase, hearings, holidays);
  const barangay = barangays.find((entry) => entry.id === kpCase.barangayId);

  return (
    <div className="space-y-5">
      <Link href="/admin/kp" className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary"><ArrowLeft size={15} aria-hidden="true" /><LocalizedText>Back to KP cases</LocalizedText></Link>
      <RecordHeader>
        <div className="px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <BrandGraphicIcon name="case-records" size={25} />
            <Heading as="h1" variant="record">{kpCase.barangayCaseNo}</Heading>
          </div>
          <p className="mt-2 text-[14px] text-text-secondary">{kpCase.natureFor}</p>
          <p className="mt-2 text-[13px] text-text-secondary"><LocalizedText>Barangay</LocalizedText> {barangay?.name ?? kpCase.barangayId} · <LocalizedText>Filed</LocalizedText> <span className="tnum">{kpCase.filedDate}</span></p>
        </div>
      </RecordHeader>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          <RecordSection title="KP workspace" description="Stage events are dated records, not complaint statuses">
            <KpCasePanel
              complaintId={complaint.id}
              initialCase={kpCase}
              initialScreening={screening}
              holidays={holidays}
              deadlines={deadlines}
              hearings={hearings}
              persons={complaint.persons ?? []}
              canManage={canManage}
            />
          </RecordSection>
          <RecordSection title="Structured parties">
            {kpCase.persons.length === 0 ? <p className="text-[13px] text-text-muted"><LocalizedText>No structured party links are recorded.</LocalizedText></p> : <ul className="space-y-3">{kpCase.persons.map((person) => <li key={`${person.side}-${person.complaintPersonId}`} className="rounded-md border border-border p-3"><p className="text-[12px] font-semibold text-text-muted">{person.side}</p><p className="mt-1 text-[14px] text-text-primary">{person.name ?? "—"}</p>{person.address && <p className="mt-1 text-[13px] text-text-secondary">{person.address}</p>}</li>)}</ul>}
          </RecordSection>
          <RecordSection title="Dated stage events">
            {kpCase.events.length === 0 ? <p className="text-[13px] text-text-muted"><LocalizedText>No stage events recorded.</LocalizedText></p> : <ol className="space-y-3">{kpCase.events.map((event) => <li key={event.id} className="border-l-2 border-accent-300 pl-3"><p className="text-[13px] font-medium text-text-primary">{event.title}</p><p className="mt-1 text-[12.5px] text-text-secondary"><span className="tnum">{event.eventDate}</span> · {event.stage}{event.hearingId ? ` · ${event.hearingId}` : ""}</p>{event.notes && <p className="mt-1 text-[13px] text-text-secondary">{event.notes}</p>}</li>)}</ol>}
          </RecordSection>
          <RecordSection title="KP forms" description="Provisional form transcription; unavailable wording is not guessed">
            <KpFormLinks caseId={kpCase.id} />
          </RecordSection>
        </div>
        <aside className="space-y-5">
          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><FileText size={16} aria-hidden="true" /><LocalizedText>Case information</LocalizedText></h2>
            <dl className="mt-3"><RecordFactRow label="Complaint status" value={complaint.status} /><RecordFactRow label="KP stage" value={kpCase.stage} /><RecordFactRow label="Outcome" value={kpCase.outcome} /><RecordFactRow label="Settlement method" value={kpCase.settlementMethod ?? "—"} /><RecordFactRow label="Venue basis" value={kpCase.venueBasis} /></dl>
            <ButtonLink href={`/admin/complaints/${complaint.id}`} variant="secondary" size="sm" className="mt-4"><LocalizedText>Open complaint</LocalizedText></ButtonLink>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><Users size={16} aria-hidden="true" /><LocalizedText>Pangkat ng Tagapagkasundo</LocalizedText></h2>
            {kpCase.pangkatMembers.length ? <ul className="mt-3 space-y-2">{kpCase.pangkatMembers.map((member) => <li key={member.id} className="text-[13px]"><span className="font-medium">{member.name}</span> · {member.role} <span className="tnum text-text-muted">{member.selectionDate}</span></li>)}</ul> : <p className="mt-2 text-[13px] text-text-muted"><LocalizedText>No Pangkat members selected.</LocalizedText></p>}
            <ButtonLink href="/admin/kp/lupon" variant="ghost" size="sm" className="mt-3"><LocalizedText>Maintain Lupon roster</LocalizedText></ButtonLink>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold"><CalendarClock size={16} aria-hidden="true" /><LocalizedText>Advisory deadlines</LocalizedText></h2>
            <ul className="mt-3 space-y-2">{deadlines.length ? deadlines.map((deadline) => <li key={deadline.key} className="text-[12.5px] text-text-secondary"><span className="font-medium text-text-primary">{deadline.label}: </span><span className="tnum">{deadline.dueDate}</span>{deadline.discrepancy && <p className="mt-1 text-[var(--warning-700)]">{deadline.discrepancy}</p>}</li>) : <li className="text-[13px] text-text-muted"><LocalizedText>Add the relevant case dates to calculate guidance.</LocalizedText></li>}</ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
