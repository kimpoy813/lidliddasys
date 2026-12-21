"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import type { LuponMemberRecord, KpCaseRecord } from "@/lib/kp-repository";
import { manilaToday } from "@/lib/manila-date";

export function LuponRosterManager({
  members,
  cases,
  canManage,
  barangayId,
}: {
  members: LuponMemberRecord[];
  cases: Array<Pick<KpCaseRecord, "id" | "barangayCaseNo" | "pangkatMembers">>;
  canManage: boolean;
  barangayId: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<LuponMemberRecord | null>(null);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [oathDate, setOathDate] = useState("");
  const [withdrawalDate, setWithdrawalDate] = useState("");
  const [withdrawalGrounds, setWithdrawalGrounds] = useState("");
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [memberId, setMemberId] = useState("");
  const [role, setRole] = useState("Member");
  const [selectionDate, setSelectionDate] = useState(manilaToday());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function edit(member?: LuponMemberRecord) {
    setEditing(member ?? null);
    setName(member?.name ?? "");
    setContact(member?.contact ?? "");
    setAppointmentDate(member?.appointmentDate ?? "");
    setOathDate(member?.oathDate ?? "");
    setWithdrawalDate(member?.withdrawalDate ?? "");
    setWithdrawalGrounds(member?.withdrawalGrounds ?? "");
    setError("");
  }

  async function send(url: string, body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The change could not be saved.");
      toast.success("Roster or Pangkat selection saved.");
      router.refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The change could not be saved.");
      toast.error(cause instanceof Error ? cause.message : "The change could not be saved.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveMember(action?: string) {
    const saved = await send("/api/kp/lupon", {
      id: editing?.id,
      barangayId,
      name,
      contact,
      appointmentDate: appointmentDate || undefined,
      oathDate: oathDate || undefined,
      withdrawalDate: withdrawalDate || undefined,
      withdrawalGrounds: withdrawalGrounds || undefined,
      action,
    });
    if (saved) edit();
  }

  async function selectPangkat() {
    await send("/api/kp/pangkat", { kpCaseId: caseId, luponMemberId: memberId, role, selectionDate });
  }

  if (!canManage) return <InsetNotice tone="info"><LocalizedText>Lupon roster management is switched off for your role.</LocalizedText></InsetNotice>;

  return (
    <div className="space-y-5">
      {error && <InsetNotice tone="danger"><p role="alert" className="text-[13px] text-[var(--danger-700)]">{error}</p></InsetNotice>}
      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold"><LocalizedText>Lupon roster</LocalizedText></h2>
          <Button size="sm" variant="secondary" onClick={() => edit()}><LocalizedText>Add roster entry</LocalizedText></Button>
        </div>
        <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Roster entries are barangay data, not user accounts. Term reminders use the recorded appointment date.</LocalizedText></p>
        {members.length === 0 ? <p className="mt-4 text-[13px] text-text-muted"><LocalizedText>No Lupon roster entries recorded.</LocalizedText></p> : <ul className="mt-4 divide-y divide-border">{members.map((member) => <li key={member.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center"><div className="flex-1"><p className="text-[14px] font-medium">{member.name}</p><p className="mt-1 text-[12.5px] text-text-secondary"><LocalizedText>Appointed</LocalizedText> <span className="tnum">{member.appointmentDate ?? "—"}</span> · <LocalizedText>Oath</LocalizedText> <span className="tnum">{member.oathDate ?? "—"}</span> · <LocalizedText>Term ends</LocalizedText> <span className="tnum">{member.termEnds ?? "—"}</span></p>{member.withdrawalDate && <p className="mt-1 text-[12.5px] text-[var(--danger-700)]"><LocalizedText>Withdrawn</LocalizedText> <span className="tnum">{member.withdrawalDate}</span>: {member.withdrawalGrounds}</p>}</div><span className="text-[12px] text-text-muted">{member.active ? <LocalizedText>Active</LocalizedText> : <LocalizedText>Inactive</LocalizedText>}</span>{member.active && member.termEnds && <span className="text-[12px] text-accent-700"><LocalizedText>Review re-constitution before</LocalizedText> <span className="tnum">{member.termEnds}</span></span>}<Button size="xs" variant="ghost" onClick={() => edit(member)}><LocalizedText>Edit</LocalizedText></Button></li>)}</ul>}
      </section>

      <section className="rounded-lg border border-border bg-tint-25 p-4">
        <h2 className="text-[15px] font-semibold"><LocalizedText>{editing ? "Edit roster entry" : "New roster entry"}</LocalizedText></h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="lupon-name" required><LocalizedText>Name</LocalizedText></Label><Input id="lupon-name" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div><Label htmlFor="lupon-contact"><LocalizedText>Contact</LocalizedText></Label><Input id="lupon-contact" value={contact} onChange={(event) => setContact(event.target.value)} /></div>
          <div><Label htmlFor="lupon-appointment"><LocalizedText>Appointment date</LocalizedText></Label><Input id="lupon-appointment" type="date" value={appointmentDate} onChange={(event) => setAppointmentDate(event.target.value)} /></div>
          <div><Label htmlFor="lupon-oath"><LocalizedText>Oath date</LocalizedText></Label><Input id="lupon-oath" type="date" value={oathDate} onChange={(event) => setOathDate(event.target.value)} /></div>
          <div><Label htmlFor="lupon-withdrawal"><LocalizedText>Withdrawal date</LocalizedText></Label><Input id="lupon-withdrawal" type="date" value={withdrawalDate} onChange={(event) => setWithdrawalDate(event.target.value)} /></div>
          <div className="sm:col-span-2"><Label htmlFor="lupon-grounds"><LocalizedText>Withdrawal grounds</LocalizedText></Label><Textarea id="lupon-grounds" value={withdrawalGrounds} onChange={(event) => setWithdrawalGrounds(event.target.value)} rows={2} /></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy || !name} onClick={() => saveMember()}><LocalizedText>Save roster entry</LocalizedText></Button><Button size="sm" variant="secondary" disabled={busy || !editing || !withdrawalDate || !withdrawalGrounds.trim()} onClick={() => saveMember("withdraw")}><LocalizedText>Record withdrawal</LocalizedText></Button><Button size="sm" variant="ghost" onClick={() => edit()}><LocalizedText>Clear</LocalizedText></Button></div>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-[15px] font-semibold"><LocalizedText>Select Pangkat members</LocalizedText></h2>
        <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Choose roster members for a case. Selection does not create an account.</LocalizedText></p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="pangkat-case"><LocalizedText>KP case</LocalizedText></Label><Select id="pangkat-case" value={caseId} onChange={(event) => setCaseId(event.target.value)}>{cases.map((item) => <option key={item.id} value={item.id}>{item.barangayCaseNo}</option>)}</Select></div>
          <div><Label htmlFor="pangkat-member"><LocalizedText>Lupon member</LocalizedText></Label><Select id="pangkat-member" value={memberId} onChange={(event) => setMemberId(event.target.value)}><option value=""><LocalizedText>Choose a member</LocalizedText></option>{members.filter((member) => member.active).map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</Select></div>
          <div><Label htmlFor="pangkat-role"><LocalizedText>Role</LocalizedText></Label><Select id="pangkat-role" value={role} onChange={(event) => setRole(event.target.value)}>{["Member", "Chairman", "Secretary"].map((option) => <option key={option} value={option} data-localize-option="true">{option}</option>)}</Select></div>
          <div><Label htmlFor="pangkat-date"><LocalizedText>Selection date</LocalizedText></Label><Input id="pangkat-date" type="date" value={selectionDate} onChange={(event) => setSelectionDate(event.target.value)} /></div>
        </div>
        <Button className="mt-3" size="sm" disabled={busy || !caseId || !memberId} onClick={selectPangkat}><LocalizedText>Save Pangkat selection</LocalizedText></Button>
        <div className="mt-4 space-y-3">{cases.map((item) => <div key={item.id} className="border-t border-border pt-3"><p className="text-[13px] font-medium">{item.barangayCaseNo}</p>{item.pangkatMembers.length ? <ul className="mt-1 text-[12.5px] text-text-secondary">{item.pangkatMembers.map((member) => <li key={member.id}>{member.name} · {member.role}</li>)}</ul> : <p className="mt-1 text-[12.5px] text-text-muted"><LocalizedText>No members selected.</LocalizedText></p>}</div>)}</div>
      </section>
    </div>
  );
}
