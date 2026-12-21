"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarClock, FilePlus2, Scale, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import {
  KP_DISPUTE_CLASSES,
  KP_EXCLUSIONS,
  KP_OUTCOMES,
  KP_SETTLEMENT_METHODS,
  KP_STAGES,
  KP_VENUE_BASES,
  type KpDeadline,
  type KpDisputeClass,
  type KpOutcome,
  type KpStage,
  type KpSettlementMethod,
  type KpVenueBasis,
} from "@/lib/kp";
import type { KpCaseRecord, KpHolidayRecord, KpScreeningRecord } from "@/lib/kp-repository";
import type { Hearing } from "@/lib/hearings";
import type { PersonInvolved } from "@/lib/types";

interface Props {
  complaintId: string;
  initialCase?: KpCaseRecord;
  initialScreening?: KpScreeningRecord;
  holidays: KpHolidayRecord[];
  deadlines: KpDeadline[];
  hearings: Hearing[];
  persons: PersonInvolved[];
  canManage: boolean;
}

export function KpCasePanel({
  complaintId,
  initialCase,
  initialScreening,
  deadlines,
  hearings,
  persons,
  canManage,
}: Props) {
  const router = useRouter();
  const toast = useToast();
  const caseRecord = initialCase;
  const [screening, setScreening] = useState(initialScreening);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sameMunicipality, setSameMunicipality] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [exceptions, setExceptions] = useState<string[]>([]);
  const [attested, setAttested] = useState(false);
  const [barangayCaseNo, setBarangayCaseNo] = useState("");
  const [natureFor, setNatureFor] = useState("");
  const [disputeClass, setDisputeClass] = useState<KpDisputeClass>("Civil");
  const [venueBasis, setVenueBasis] = useState<KpVenueBasis>("Same barangay");
  const [venueAttested, setVenueAttested] = useState(false);
  const [updateAttested, setUpdateAttested] = useState(false);
  const [propertyBarangays, setPropertyBarangays] = useState("");
  const [respondentBarangays, setRespondentBarangays] = useState("");
  const [greaterPortionBarangay, setGreaterPortionBarangay] = useState("");
  const [workplaceOrSchoolBarangay, setWorkplaceOrSchoolBarangay] = useState("");
  const [venueNotes, setVenueNotes] = useState("");
  const [settlementDate, setSettlementDate] = useState(initialCase?.settlementDate ?? "");
  const [finalOutcomeDate, setFinalOutcomeDate] = useState(initialCase?.finalOutcomeDate ?? "");
  const [filedDate, setFiledDate] = useState("");
  const [respondentNames, setRespondentNames] = useState("");
  const [selectedRespondents, setSelectedRespondents] = useState<string[]>([]);
  const [stage, setStage] = useState<KpStage>(initialCase?.stage ?? "Filed");
  const [outcome, setOutcome] = useState<KpOutcome>(initialCase?.outcome ?? "Pending");
  const [settlementMethod, setSettlementMethod] = useState<KpSettlementMethod | "">(initialCase?.settlementMethod ?? "");
  const [monitoringNotes, setMonitoringNotes] = useState(initialCase?.monitoringNotes ?? "");
  const [eventDate, setEventDate] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventHearingId, setEventHearingId] = useState("");

  async function send(url: string, body: Record<string, unknown>, method = "POST") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The change could not be saved.");
      return data;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The change could not be saved.");
      toast.error(cause instanceof Error ? cause.message : "The change could not be saved.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  async function submitScreening() {
    const data = await send(`/api/complaints/${complaintId}/kp/screen`, {
      sameMunicipality,
      conditions: Object.fromEntries(selected.map((id) => [id, true])),
      exceptions: Object.fromEntries(exceptions.map((id) => [id, true])),
      staffAttested: attested,
    });
    if (!data) return;
    setScreening(data.screening);
    toast.success(data.referralRequired ? "Screening recorded. A referral is available; KP cannot be opened." : "Covered screening recorded. Staff may review the case details.");
    router.refresh();
  }

  async function openCase() {
    const respondents = respondentNames.split(/[\n,]/).map((name) => name.trim()).filter(Boolean).map((name) => ({ name }));
    const data = await send(`/api/complaints/${complaintId}/kp/open`, {
      barangayCaseNo,
      natureFor,
      disputeClass,
      venueBasis,
      filedDate: filedDate || undefined,
      respondentPersonIds: selectedRespondents,
      respondents,
      venueAttested,
      venueDetails: {
        propertyBarangays: propertyBarangays.split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
        respondentBarangays: respondentBarangays.split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
        greaterPortionBarangay,
        workplaceOrSchoolBarangay,
        notes: venueNotes,
      },
    });
    if (!data) return;
    toast.success("KP case opened. The complaint remains In Progress; KP stage is tracked separately.");
    router.refresh();
  }

  async function updateCase() {
    const data = await send(`/api/kp/cases/${caseRecord?.id ?? ""}`, {
      stage,
      outcome,
      settlementMethod: settlementMethod || null,
      settlementDate: settlementDate || null,
      finalOutcomeDate: finalOutcomeDate || null,
      monitoringNotes,
      staffAttested: updateAttested,
      event: eventDate || eventTitle
        ? { eventDate, title: eventTitle, stage, hearingId: eventHearingId || undefined }
        : undefined,
    }, "PATCH");
    if (!data) return;
    toast.success("KP stage and outcome recorded. Resolve the complaint separately when staff confirm it is complete.");
    setEventDate("");
    setEventTitle("");
    setEventHearingId("");
    router.refresh();
  }

  if (!canManage) {
    return (
      <InsetNotice tone="info" className="px-4 py-3">
        <p className="text-[14px] text-text-secondary"><LocalizedText>KP case management is switched off for your role.</LocalizedText></p>
      </InsetNotice>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <span className="flex h-[1.55em] shrink-0 items-center text-accent-700"><Scale size={18} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-text-primary"><LocalizedText>Katarungang Pambarangay</LocalizedText></h3>
          <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>KP stages are separate from the complaint status. Dates are advisory; staff confirm and attest to each decision.</LocalizedText>
          </p>
        </div>
      </div>

      {error && <InsetNotice tone="danger" className="px-3 py-2"><p role="alert" className="text-[13px] text-[var(--danger-700)]">{error}</p></InsetNotice>}

      {caseRecord ? (
        <div className="space-y-4 rounded-md border border-border bg-tint-25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-text-primary"><LocalizedText>Barangay Case No.</LocalizedText> {caseRecord.barangayCaseNo}</p>
              <p className="mt-1 text-[13px] text-text-secondary">{caseRecord.natureFor}</p>
            </div>
            <Link href={`/admin/kp/${caseRecord.id}`} className="text-[13px] font-medium text-brand-blue underline underline-offset-4">
              <LocalizedText>Open KP case workspace</LocalizedText>
            </Link>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-[12px] text-text-muted"><LocalizedText>KP stage</LocalizedText></dt><dd className="mt-1 text-[14px] font-medium">{caseRecord.stage}</dd></div>
            <div><dt className="text-[12px] text-text-muted"><LocalizedText>Outcome</LocalizedText></dt><dd className="mt-1 text-[14px] font-medium">{caseRecord.outcome}</dd></div>
            <div><dt className="text-[12px] text-text-muted"><LocalizedText>Nature</LocalizedText></dt><dd className="mt-1 text-[14px]">{caseRecord.disputeClass}</dd></div>
            <div><dt className="text-[12px] text-text-muted"><LocalizedText>Venue basis</LocalizedText></dt><dd className="mt-1 text-[14px]">{caseRecord.venueBasis}</dd></div>
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="kp-stage"><LocalizedText>Record stage</LocalizedText></Label>
              <Select id="kp-stage" value={stage} onChange={(event) => setStage(event.target.value as KpStage)}>
                {KP_STAGES.map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="kp-outcome"><LocalizedText>Record outcome</LocalizedText></Label>
              <Select id="kp-outcome" value={outcome} onChange={(event) => setOutcome(event.target.value as KpOutcome)}>
                {KP_OUTCOMES.map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}
              </Select>
            </div>
            {outcome === "Settled" && (
              <div>
                <Label htmlFor="kp-method" required><LocalizedText>Settlement method</LocalizedText></Label>
                <Select id="kp-method" value={settlementMethod} onChange={(event) => setSettlementMethod(event.target.value as KpSettlementMethod)}>
                  <option value=""><LocalizedText>Choose a method</LocalizedText></option>
                  {KP_SETTLEMENT_METHODS.map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}
                </Select>
              </div>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="kp-settlement-date"><LocalizedText>Settlement date</LocalizedText></Label><Input id="kp-settlement-date" type="date" value={settlementDate} onChange={(event) => setSettlementDate(event.target.value)} /></div>
            <div><Label htmlFor="kp-final-outcome-date"><LocalizedText>Final outcome date</LocalizedText></Label><Input id="kp-final-outcome-date" type="date" value={finalOutcomeDate} onChange={(event) => setFinalOutcomeDate(event.target.value)} /></div>
          </div>
          <div>
            <Label htmlFor="kp-monitoring"><LocalizedText>Monitoring notes</LocalizedText></Label>
            <Textarea id="kp-monitoring" value={monitoringNotes} onChange={(event) => setMonitoringNotes(event.target.value)} rows={3} />
          </div>
          <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={updateAttested} onChange={(event) => setUpdateAttested(event.target.checked)} /><span><LocalizedText>I confirm and attest to this KP stage, outcome, and dated event record</LocalizedText></span></label>
          <fieldset className="rounded-md border border-border bg-surface p-3">
            <legend className="px-1 text-[13px] font-semibold"><LocalizedText>Add a dated stage event</LocalizedText></legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="kp-event-date"><LocalizedText>Event date</LocalizedText></Label><Input id="kp-event-date" type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></div>
              <div><Label htmlFor="kp-event-title"><LocalizedText>Event title</LocalizedText></Label><Input id="kp-event-title" value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} /></div>
              <div className="sm:col-span-2"><Label htmlFor="kp-event-hearing"><LocalizedText>Linked hearing (optional)</LocalizedText></Label>
                <Select id="kp-event-hearing" value={eventHearingId} onChange={(event) => setEventHearingId(event.target.value)}>
                  <option value=""><LocalizedText>No hearing linked</LocalizedText></option>
                  {hearings.map((hearing) => <option key={hearing.id} value={hearing.id}>{hearing.purpose} · {hearing.hearingAt}</option>)}
                </Select>
              </div>
            </div>
          </fieldset>
          <Button size="sm" disabled={busy || !updateAttested || (outcome === "Settled" && !settlementMethod)} onClick={updateCase}>
            <LocalizedText>{busy ? "Saving…" : "Save KP update"}</LocalizedText>
          </Button>
          {deadlines.length > 0 && (
            <div>
              <h4 className="flex items-center gap-1.5 text-[13px] font-semibold"><CalendarClock size={14} aria-hidden="true" /><LocalizedText>Advisory dates</LocalizedText></h4>
              <ul className="mt-2 space-y-2">
                {deadlines.map((deadline) => <li key={deadline.key} className="border-l-2 border-accent-300 pl-3 text-[12.5px] text-text-secondary"><span className="font-medium text-text-primary">{deadline.label}: </span><span className="tnum">{deadline.dueDate}</span>{deadline.discrepancy && <p className="mt-1 text-[12px] text-[var(--warning-700)]">{deadline.discrepancy}</p>}</li>)}
              </ul>
            </div>
          )}
        </div>
      ) : screening?.covered ? (
        <div className="space-y-3 rounded-md border border-border bg-tint-25 p-4">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--success-700)]"><ShieldCheck size={15} aria-hidden="true" /><LocalizedText>Covered screening attested</LocalizedText></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="kp-case-no" required><LocalizedText>Barangay Case No.</LocalizedText></Label><Input id="kp-case-no" value={barangayCaseNo} onChange={(event) => setBarangayCaseNo(event.target.value)} /></div>
            <div><Label htmlFor="kp-filed" required><LocalizedText>Filing date</LocalizedText></Label><Input id="kp-filed" type="date" value={filedDate} onChange={(event) => setFiledDate(event.target.value)} /></div>
            <div className="sm:col-span-2"><Label htmlFor="kp-nature" required><LocalizedText>For / nature of dispute</LocalizedText></Label><Textarea id="kp-nature" value={natureFor} onChange={(event) => setNatureFor(event.target.value)} rows={2} /></div>
            <div><Label htmlFor="kp-class"><LocalizedText>Nature category</LocalizedText></Label><Select id="kp-class" value={disputeClass} onChange={(event) => setDisputeClass(event.target.value as KpDisputeClass)}>{KP_DISPUTE_CLASSES.map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}</Select></div>
            <div><Label htmlFor="kp-venue"><LocalizedText>Venue basis</LocalizedText></Label><Select id="kp-venue" value={venueBasis} onChange={(event) => setVenueBasis(event.target.value as KpVenueBasis)}>{KP_VENUE_BASES.map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}</Select><FieldHint><LocalizedText>Staff must confirm the venue before opening.</LocalizedText></FieldHint></div>
            <div><Label htmlFor="kp-property-barangays"><LocalizedText>Property barangay(s), if applicable</LocalizedText></Label><Input id="kp-property-barangays" value={propertyBarangays} onChange={(event) => setPropertyBarangays(event.target.value)} /></div>
            <div><Label htmlFor="kp-greater-portion"><LocalizedText>Greater portion barangay, if applicable</LocalizedText></Label><Input id="kp-greater-portion" value={greaterPortionBarangay} onChange={(event) => setGreaterPortionBarangay(event.target.value)} /></div>
            <div><Label htmlFor="kp-respondent-barangays"><LocalizedText>Respondent barangay(s), if applicable</LocalizedText></Label><Input id="kp-respondent-barangays" value={respondentBarangays} onChange={(event) => setRespondentBarangays(event.target.value)} /></div>
            <div><Label htmlFor="kp-workplace-school"><LocalizedText>Workplace or school barangay, if applicable</LocalizedText></Label><Input id="kp-workplace-school" value={workplaceOrSchoolBarangay} onChange={(event) => setWorkplaceOrSchoolBarangay(event.target.value)} /></div>
            <div className="sm:col-span-2"><Label htmlFor="kp-venue-notes"><LocalizedText>Venue notes</LocalizedText></Label><Textarea id="kp-venue-notes" value={venueNotes} onChange={(event) => setVenueNotes(event.target.value)} rows={2} /></div>
            <label className="flex items-start gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={venueAttested} onChange={(event) => setVenueAttested(event.target.checked)} /><span><LocalizedText>I attest to the venue basis and the venue facts above</LocalizedText></span></label>
            <div className="sm:col-span-2"><Label htmlFor="kp-respondents"><LocalizedText>Respondents</LocalizedText></Label><Textarea id="kp-respondents" value={respondentNames} onChange={(event) => setRespondentNames(event.target.value)} rows={2} placeholder="One name per line" /><FieldHint><LocalizedText>Names are stored in the complaint&apos;s structured persons list, not as user accounts.</LocalizedText></FieldHint></div>
            {persons.length > 0 && <div className="sm:col-span-2"><Label htmlFor="kp-existing-respondents"><LocalizedText>Or select existing respondents</LocalizedText></Label><Select id="kp-existing-respondents" multiple value={selectedRespondents} onChange={(event) => setSelectedRespondents(Array.from(event.target.selectedOptions, (option) => option.value))}>{persons.filter((person) => person.involvement === "Person complained against").map((person) => <option key={person.id} value={person.id}>{person.name ?? person.details ?? person.id}</option>)}</Select></div>}
          </div>
          <Button size="sm" disabled={busy || !barangayCaseNo || !natureFor || !venueAttested || (!respondentNames.trim() && !selectedRespondents.length)} onClick={openCase}><FilePlus2 size={14} aria-hidden="true" /><LocalizedText>{busy ? "Opening…" : "Open KP case"}</LocalizedText></Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-md border border-border bg-tint-25 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={sameMunicipality} onChange={(event) => setSameMunicipality(event.target.checked)} /><span><LocalizedText>Parties actually reside in the same city or municipality</LocalizedText></span></label>
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} /><span><LocalizedText>I have reviewed and attested to this checklist</LocalizedText></span></label>
          </div>
          <fieldset><legend className="text-[13px] font-semibold"><LocalizedText>Covered/excluded checklist</LocalizedText></legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{KP_EXCLUSIONS.map((rule) => <label key={rule.id} className="flex items-start gap-2 text-[12.5px]"><input type="checkbox" checked={selected.includes(rule.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, rule.id] : current.filter((id) => id !== rule.id))} /><span>{rule.label}{rule.sensitive && <span className="ml-1 text-[var(--danger-700)]"><LocalizedText>(sensitive: minimal data only)</LocalizedText></span>}</span></label>)}</div></fieldset>
          <fieldset><legend className="text-[13px] font-semibold"><LocalizedText>Staff-attested exceptions</LocalizedText></legend><div className="mt-2 grid gap-2">{(["differentMunicipalities", "realPropertyDifferentMunicipalities"] as const).map((id) => <label key={id} className="flex items-start gap-2 text-[12.5px]"><input type="checkbox" checked={exceptions.includes(id)} onChange={(event) => setExceptions((current) => event.target.checked ? [...current, id] : current.filter((value) => value !== id))} /><span>{id === "differentMunicipalities" ? "Adjoining municipalities and parties agree to an appropriate Lupon" : "Parties agree to an appropriate Lupon for the property dispute"}</span></label>)}</div></fieldset>
          {screening && !screening.covered && <InsetNotice tone="warning" className="px-3 py-2"><p className="text-[13px]"><LocalizedText>KP opening is blocked. Use the referral workflow; sensitive exclusions require minimal data and no mediation forms.</LocalizedText></p><Link className="mt-2 inline-block text-[13px] font-medium text-brand-blue underline" href={`/admin/referrals/new?complaintId=${complaintId}`}><LocalizedText>Offer minimal referral</LocalizedText></Link></InsetNotice>}
          <Button size="sm" disabled={busy || !attested} onClick={submitScreening}><LocalizedText>{busy ? "Saving…" : "Save screening"}</LocalizedText></Button>
        </div>
      )}
    </div>
  );
}
