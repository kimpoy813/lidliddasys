"use client";
import { manilaToday } from "@/lib/manila-date";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import type { ReferralRecord } from "@/lib/kp-repository";
import type { KpHolidayRecord } from "@/lib/kp-repository";
import {
  REFERRAL_CLIENT_TYPES,
  REFERRAL_RESPONSE_STATUSES,
  referralFollowUpDate,
  type ReferralClientType,
} from "@/lib/referrals";

export function ReferralPanel({
  complaintId,
  trackingNumber,
  initialReferrals,
  holidays,
  canManage,
  defaultClientType = "WC",
}: {
  complaintId: string;
  trackingNumber: string;
  initialReferrals: ReferralRecord[];
  holidays: KpHolidayRecord[];
  canManage: boolean;
  defaultClientType?: ReferralClientType;
}) {
  const router = useRouter();
  const toast = useToast();
  const [destination, setDestination] = useState("");
  const [clientType, setClientType] = useState<ReferralClientType>(defaultClientType);
  const [trackingReference, setTrackingReference] = useState(trackingNumber);
  const [releasedDate, setReleasedDate] = useState(manilaToday());
  const [letterGenerated, setLetterGenerated] = useState(false);
  const [cssEnabled, setCssEnabled] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInAddress, setWalkInAddress] = useState("");
  const [walkInContact, setWalkInContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const holidayInput = holidays.map((holiday) => ({ date: holiday.date, name: holiday.name }));
  const followUpDate = referralFollowUpDate(releasedDate, holidayInput);

  async function save() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/referrals`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, clientType, trackingReference, releasedDate, letterGenerated, cssEnabled, walkInName, walkInAddress, walkInContact }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The referral could not be saved.");
      toast.success(`Referral recorded. Follow-up guidance: ${followUpDate}.`);
      setDestination(""); setLetterGenerated(false); setCssEnabled(false);
      router.refresh();
    } catch (cause) { const message = cause instanceof Error ? cause.message : "The referral could not be saved."; setError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  async function update(id: string, patch: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/referrals/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The referral could not be updated.");
      toast.success("Referral updated."); router.refresh();
    } catch (cause) { const message = cause instanceof Error ? cause.message : "The referral could not be updated."; setError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  if (!canManage) return <InsetNotice tone="info"><p className="text-[13px]">Referral management is switched off for your role.</p></InsetNotice>;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-[15px] font-semibold"><LocalizedText>Referrals and follow-up</LocalizedText></h3>
        <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Record the destination and response. No approval routing or sourced referral-letter wording is generated.</LocalizedText></p>
      </div>
      {error && <InsetNotice tone="danger"><p role="alert" className="text-[13px] text-[var(--danger-700)]">{error}</p></InsetNotice>}
      <div className="grid gap-3 rounded-md border border-border bg-tint-25 p-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Label htmlFor="referral-destination" required><LocalizedText>Destination</LocalizedText></Label><Input id="referral-destination" value={destination} onChange={(event) => setDestination(event.target.value)} /></div>
        <div><Label htmlFor="referral-client-type"><LocalizedText>Client type (display prefix)</LocalizedText></Label><Select id="referral-client-type" value={clientType} onChange={(event) => setClientType(event.target.value as ReferralClientType)}>{REFERRAL_CLIENT_TYPES.map((type) => <option key={type} value={type} data-localize-option="true">{type}</option>)}</Select></div>
        <div><Label htmlFor="referral-reference" required><LocalizedText>BaraAction tracking reference</LocalizedText></Label><Input id="referral-reference" value={trackingReference} onChange={(event) => setTrackingReference(event.target.value)} /></div>
        <div><Label htmlFor="referral-released" required><LocalizedText>Release date</LocalizedText></Label><Input id="referral-released" type="date" value={releasedDate} onChange={(event) => setReleasedDate(event.target.value)} /></div>
        <div><Label htmlFor="referral-follow-up"><LocalizedText>20-working-day follow-up</LocalizedText></Label><Input id="referral-follow-up" value={followUpDate} readOnly /></div>
        {clientType === "WC" && <><div><Label htmlFor="referral-name"><LocalizedText>Walk-in name</LocalizedText></Label><Input id="referral-name" value={walkInName} onChange={(event) => setWalkInName(event.target.value)} /></div><div><Label htmlFor="referral-contact"><LocalizedText>Walk-in contact</LocalizedText></Label><Input id="referral-contact" value={walkInContact} onChange={(event) => setWalkInContact(event.target.value)} /></div><div className="sm:col-span-2"><Label htmlFor="referral-address"><LocalizedText>Walk-in address</LocalizedText></Label><Textarea id="referral-address" value={walkInAddress} onChange={(event) => setWalkInAddress(event.target.value)} rows={2} /></div></>}
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={letterGenerated} onChange={(event) => setLetterGenerated(event.target.checked)} /><span><LocalizedText>Verified letter generated outside this record</LocalizedText></span></label>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={cssEnabled} onChange={(event) => setCssEnabled(event.target.checked)} /><span><LocalizedText>Optional Client Satisfaction Survey</LocalizedText></span></label>
        <div className="sm:col-span-2"><Button size="sm" disabled={busy || !destination || !trackingReference || !releasedDate} onClick={save}><Send size={14} aria-hidden="true" /><LocalizedText>Record referral</LocalizedText></Button></div>
      </div>
      <div className="space-y-2">
        <h4 className="text-[13px] font-semibold"><LocalizedText>Recorded referrals</LocalizedText></h4>
        {initialReferrals.length === 0 ? <p className="text-[13px] text-text-muted"><LocalizedText>No referrals recorded.</LocalizedText></p> : initialReferrals.map((referral) => <div key={referral.id} className="rounded-md border border-border p-3 text-[12.5px]"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{referral.destination}</p><p className="mt-1 text-text-secondary">{referral.clientType} · {referral.trackingReference} · Released <span className="tnum">{referral.releasedDate}</span></p></div><span className="text-text-muted">Follow-up <span className="tnum">{referral.followUpDate ?? "—"}</span></span></div><div className="mt-2 flex flex-wrap items-end gap-2"><div><Label htmlFor={`response-${referral.id}`}>Response status</Label><Select id={`response-${referral.id}`} defaultValue={referral.responseStatus} onChange={(event) => update(referral.id, { responseStatus: event.target.value })}>{REFERRAL_RESPONSE_STATUSES.map((status) => <option key={status} value={status} data-localize-option="true">{status}</option>)}</Select></div><span className="pb-2 text-text-muted">{referral.letterGenerated ? "Letter generation recorded; template not reproduced" : "No letter generation recorded"}</span></div></div>)}
      </div>
    </div>
  );
}
