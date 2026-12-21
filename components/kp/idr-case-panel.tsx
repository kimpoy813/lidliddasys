"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import {
  IDR_DISPOSITION_TYPES,
  IDR_HEARING_TERMS,
  IDR_OUTCOMES,
  IDR_STAGES,
  IDR_VENUE_RULES,
  idrVenueGuidance,
  idrVenueRuleForFacts,
  isIdrVenueBasis,
  type IdrHearingType,
  type IdrOutcome,
  type IdrStage,
} from "@/lib/kp";
import type { IdrCaseRecord } from "@/lib/kp-repository";
import type { Hearing } from "@/lib/hearings";

function initialVenueFacts(initialCase?: IdrCaseRecord) {
  const details = initialCase?.venueDetails ?? {};
  const recordedTribe = details.sameTribe;
  const recordedDomain = details.sameDomain;
  if (typeof recordedTribe === "boolean" || typeof recordedDomain === "boolean") {
    return {
      sameTribe: typeof recordedTribe === "boolean" ? recordedTribe : true,
      sameDomain: typeof recordedDomain === "boolean" ? recordedDomain : true,
    };
  }
  // Read pre-venue-details records without presenting a misleading rule.
  if (initialCase && isIdrVenueBasis(initialCase.venueBasis)) {
    if (initialCase.venueBasis === IDR_VENUE_RULES[1]) return { sameTribe: true, sameDomain: false };
    if (initialCase.venueBasis === IDR_VENUE_RULES[2]) return { sameTribe: false, sameDomain: true };
  }
  return { sameTribe: true, sameDomain: true };
}

export function IdrCasePanel({
  complaintId,
  initialCase,
  hearings,
  canManage,
}: {
  complaintId: string;
  initialCase?: IdrCaseRecord;
  hearings: Hearing[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [community, setCommunity] = useState(initialCase?.community ?? "");
  const [tribe, setTribe] = useState(initialCase?.tribe ?? "");
  const [ancestralDomain, setAncestralDomain] = useState(initialCase?.ancestralDomain ?? "");
  const [tribalLeader, setTribalLeader] = useState(initialCase?.tribalLeader ?? "");
  const [ipoPresident, setIpoPresident] = useState(initialCase?.ipoPresident ?? "");
  const [documenter, setDocumenter] = useState(initialCase?.documenter ?? "");
  const [elders, setElders] = useState(initialCase?.elders.join("\n") ?? "");
  const initialFacts = initialVenueFacts(initialCase);
  const [venueBasis, setVenueBasis] = useState(initialCase?.venueBasis ?? IDR_VENUE_RULES[0]);
  const [hearingType, setHearingType] = useState<IdrHearingType>(initialCase?.hearingType ?? "tongtonganSapit");
  const [sameTribe, setSameTribe] = useState(initialFacts.sameTribe);
  const [sameDomain, setSameDomain] = useState(initialFacts.sameDomain);
  const [venueLocation, setVenueLocation] = useState(typeof initialCase?.venueDetails.location === "string" ? initialCase.venueDetails.location : "");
  const [venueNotes, setVenueNotes] = useState(typeof initialCase?.venueDetails.notes === "string" ? initialCase.venueDetails.notes : "");
  const [venueAttested, setVenueAttested] = useState(false);
  const [venueChanged, setVenueChanged] = useState(false);
  const [stage, setStage] = useState<IdrStage>(initialCase?.stage ?? "Filed");
  const [outcome, setOutcome] = useState<IdrOutcome>(initialCase?.outcome ?? "Pending");
  const [monitoringNotes, setMonitoringNotes] = useState(initialCase?.monitoringNotes ?? "");
  const [eventDate, setEventDate] = useState("");
  const [term, setTerm] = useState<string>(IDR_HEARING_TERMS.tongtonganSapit[0]);
  const [hearingId, setHearingId] = useState("");
  const [eventNotes, setEventNotes] = useState("");
  const [dispositionType, setDispositionType] = useState("");
  const [dispositionNotes, setDispositionNotes] = useState("");
  const [elderAttested, setElderAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function changeVenueFacts(nextSameTribe: boolean, nextSameDomain: boolean) {
    setSameTribe(nextSameTribe);
    setSameDomain(nextSameDomain);
    setVenueBasis(idrVenueRuleForFacts(nextSameTribe, nextSameDomain));
    setVenueChanged(true);
    setVenueAttested(false);
  }

  function changeVenueBasis(nextBasis: string) {
    if (!isIdrVenueBasis(nextBasis)) return;
    setVenueBasis(nextBasis);
    setVenueChanged(true);
    setVenueAttested(false);
  }

  async function send(url: string, body: Record<string, unknown>, method = "POST") {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The IDR record could not be saved.");
      setMessage("IDR record saved. Staff confirm the community’s decision; no remedy is prescribed.");
      router.refresh();
      return data;
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The IDR record could not be saved."); return undefined; }
    finally { setBusy(false); }
  }

  function openCase() {
    return send(`/api/complaints/${complaintId}/idr`, {
      community, tribe, ancestralDomain, tribalLeader, ipoPresident, documenter,
      elders: elders.split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
      venueBasis, hearingType, sameTribe, sameDomain, venueAttested,
      venueDetails: { sameTribe, sameDomain, location: venueLocation, notes: venueNotes },
    });
  }

  function updateCase() {
    const hasEvent = Boolean(eventDate || hearingId || eventNotes || dispositionType || dispositionNotes);
    return send(`/api/idr/cases/${initialCase?.id ?? ""}`, {
      community, tribe, ancestralDomain, tribalLeader, ipoPresident, documenter,
      elders: elders.split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
      venueBasis, hearingType, stage, outcome, monitoringNotes,
      sameTribe, sameDomain,
      venueDetails: { sameTribe, sameDomain, location: venueLocation, notes: venueNotes },
      venueAttested: venueChanged ? venueAttested : undefined,
      event: hasEvent ? { eventDate, term, hearingId: hearingId || undefined, notes: eventNotes, dispositionType: dispositionType || undefined, dispositionNotes, elderAttested } : undefined,
    }, "PATCH");
  }

  if (!canManage) return <InsetNotice tone="info"><p className="text-[13px]">IDR management is switched off for your role.</p></InsetNotice>;

  return <div className="space-y-4">
    <div><h3 className="text-[15px] font-semibold"><LocalizedText>Indigenous Dispute Resolution</LocalizedText></h3><p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Record community, tribal leadership, elders, venue, and the exact hearing terms. Decisions remain with the elders.</LocalizedText></p></div>
    <InsetNotice tone="warning" className="px-3 py-2"><p className="text-[12.5px]"><LocalizedText>Provisional source wording: hearing terms, dispositions, and venue rules require controlled-source verification before official reliance.</LocalizedText></p></InsetNotice>
    {message && <p role="status" className="text-[13px] text-brand-green">{message}</p>}
    {error && <InsetNotice tone="danger"><p role="alert" className="text-[13px] text-[var(--danger-700)]">{error}</p></InsetNotice>}
    <div className="grid gap-3 rounded-md border border-border bg-tint-25 p-4 sm:grid-cols-2">
      <div><Label htmlFor="idr-community" required><LocalizedText>Community</LocalizedText></Label><Input id="idr-community" value={community} onChange={(event) => setCommunity(event.target.value)} /></div>
      <div><Label htmlFor="idr-tribe" required><LocalizedText>Tribe</LocalizedText></Label><Input id="idr-tribe" value={tribe} onChange={(event) => setTribe(event.target.value)} /></div>
      <div className="sm:col-span-2"><Label htmlFor="idr-domain" required><LocalizedText>Ancestral domain</LocalizedText></Label><Input id="idr-domain" value={ancestralDomain} onChange={(event) => setAncestralDomain(event.target.value)} /></div>
      <div><Label htmlFor="idr-tribal-leader"><LocalizedText>Tribal leader</LocalizedText></Label><Input id="idr-tribal-leader" value={tribalLeader} onChange={(event) => setTribalLeader(event.target.value)} /></div>
      <div><Label htmlFor="idr-ipo-president"><LocalizedText>IPO president</LocalizedText></Label><Input id="idr-ipo-president" value={ipoPresident} onChange={(event) => setIpoPresident(event.target.value)} /></div>
      <div><Label htmlFor="idr-documenter"><LocalizedText>Documenter</LocalizedText></Label><Input id="idr-documenter" value={documenter} onChange={(event) => setDocumenter(event.target.value)} /></div>
      <div><Label htmlFor="idr-elders"><LocalizedText>Elders (one per line)</LocalizedText></Label><Textarea id="idr-elders" value={elders} onChange={(event) => setElders(event.target.value)} rows={3} /></div>
      <div className="sm:col-span-2"><Label htmlFor="idr-venue" required><LocalizedText>Venue basis (exact deck rule)</LocalizedText></Label><Select id="idr-venue" value={venueBasis} onChange={(event) => changeVenueBasis(event.target.value)}>{IDR_VENUE_RULES.map((rule) => <option key={rule} value={rule}>{rule}</option>)}</Select><p className="mt-1 text-[12px] text-text-secondary">{idrVenueGuidance({ sameTribe, sameDomain }).join(" ")}</p></div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={sameTribe} onChange={(event) => changeVenueFacts(event.target.checked, sameDomain)} /><span><LocalizedText>Parties are from the same tribe</LocalizedText></span></label>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={sameDomain} onChange={(event) => changeVenueFacts(sameTribe, event.target.checked)} /><span><LocalizedText>Parties are from the same ancestral domain</LocalizedText></span></label>
      <div><Label htmlFor="idr-venue-location"><LocalizedText>Actual Council, boundary, or neutral site</LocalizedText></Label><Input id="idr-venue-location" value={venueLocation} onChange={(event) => { setVenueLocation(event.target.value); setVenueChanged(true); setVenueAttested(false); }} /></div>
      <div><Label htmlFor="idr-venue-notes"><LocalizedText>Venue notes</LocalizedText></Label><Input id="idr-venue-notes" value={venueNotes} onChange={(event) => { setVenueNotes(event.target.value); setVenueChanged(true); setVenueAttested(false); }} /></div>
      <div className="sm:col-span-2"><Label htmlFor="idr-hearing-type"><LocalizedText>Hearing process</LocalizedText></Label><Select id="idr-hearing-type" value={hearingType} onChange={(event) => { const value = event.target.value as IdrHearingType; setHearingType(value); setTerm(IDR_HEARING_TERMS[value][0]); }}><option value="tongtonganSapit">Tongtongan/Sapit</option><option value="samo">Samo</option></Select></div>
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={venueAttested} onChange={(event) => setVenueAttested(event.target.checked)} /><span><LocalizedText>I attest to the venue basis</LocalizedText></span></label>
    </div>
    {!initialCase ? <Button size="sm" disabled={busy || !community || !tribe || !ancestralDomain || !venueBasis || !venueAttested} onClick={openCase}><LocalizedText>Open IDR case</LocalizedText></Button> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="idr-stage"><LocalizedText>Stage</LocalizedText></Label><Select id="idr-stage" value={stage} onChange={(event) => setStage(event.target.value as IdrStage)}>{IDR_STAGES.map((value) => <option key={value} value={value} data-localize-option="true">{value}</option>)}</Select></div>
        <div><Label htmlFor="idr-outcome"><LocalizedText>Outcome</LocalizedText></Label><Select id="idr-outcome" value={outcome} onChange={(event) => setOutcome(event.target.value as IdrOutcome)}>{IDR_OUTCOMES.map((value) => <option key={value} value={value} data-localize-option="true">{value}</option>)}</Select></div>
      </div>
      <div><Label htmlFor="idr-monitoring"><LocalizedText>Monitoring notes</LocalizedText></Label><Textarea id="idr-monitoring" value={monitoringNotes} onChange={(event) => setMonitoringNotes(event.target.value)} rows={3} /></div>
      <fieldset className="rounded-md border border-border bg-surface p-3"><legend className="px-1 text-[13px] font-semibold"><LocalizedText>Add an exact hearing term</LocalizedText></legend><div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="idr-event-date"><LocalizedText>Event date</LocalizedText></Label><Input id="idr-event-date" type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></div>
        <div><Label htmlFor="idr-term"><LocalizedText>Term</LocalizedText></Label><Select id="idr-term" value={term} onChange={(event) => setTerm(event.target.value)}>{IDR_HEARING_TERMS[hearingType].map((value) => <option key={value} value={value}>{value}</option>)}</Select></div>
        <div className="sm:col-span-2"><Label htmlFor="idr-hearing"><LocalizedText>Linked hearing (optional)</LocalizedText></Label><Select id="idr-hearing" value={hearingId} onChange={(event) => setHearingId(event.target.value)}><option value="">No hearing linked</option>{hearings.filter((hearing) => !hearing.kpCaseId).map((hearing) => <option key={hearing.id} value={hearing.id}>{hearing.purpose} · {hearing.hearingAt}</option>)}</Select></div>
        <div className="sm:col-span-2"><Label htmlFor="idr-event-notes"><LocalizedText>Actual notes</LocalizedText></Label><Textarea id="idr-event-notes" value={eventNotes} onChange={(event) => setEventNotes(event.target.value)} rows={2} /></div>
        <div><Label htmlFor="idr-disposition"><LocalizedText>Elder-decided disposition (optional)</LocalizedText></Label><Select id="idr-disposition" value={dispositionType} onChange={(event) => setDispositionType(event.target.value)}><option value="">None recorded</option>{IDR_DISPOSITION_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}</Select></div>
        <div><Label htmlFor="idr-disposition-notes"><LocalizedText>Actual sanction/gift notes</LocalizedText></Label><Input id="idr-disposition-notes" value={dispositionNotes} onChange={(event) => setDispositionNotes(event.target.value)} /></div>
        <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={elderAttested} onChange={(event) => setElderAttested(event.target.checked)} /><span><LocalizedText>The elders decided this disposition; I attest to the record</LocalizedText></span></label>
      </div></fieldset>
      <Button size="sm" disabled={busy || Boolean(dispositionType && (!elderAttested || !dispositionNotes))} onClick={updateCase}><LocalizedText>Save IDR update</LocalizedText></Button>
      <div><h4 className="text-[13px] font-semibold"><LocalizedText message="Exact {process} terms" values={{ process: hearingType === "samo" ? "Samo" : "Tongtongan/Sapit" }} /></h4><ol className="mt-2 list-decimal space-y-1 pl-5 text-[12.5px] text-text-secondary">{IDR_HEARING_TERMS[hearingType].map((value) => <li key={value}>{value}</li>)}</ol></div>
      {initialCase.events.length > 0 && <div><h4 className="text-[13px] font-semibold"><LocalizedText>Recorded hearing events</LocalizedText></h4><ul className="mt-2 space-y-2">{initialCase.events.map((event) => <li key={event.id} className="rounded-md border border-border p-3 text-[12.5px]"><p className="font-medium">{event.term}</p><p className="mt-1 text-text-secondary"><span className="tnum">{event.eventDate}</span> · Sequence {event.sequence}{event.dispositionType ? ` · ${event.dispositionType}: ${event.dispositionNotes}` : ""}</p></li>)}</ul></div>}
    </>}
  </div>;
}
