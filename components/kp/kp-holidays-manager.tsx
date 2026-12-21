"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import type { KpHolidayRecord } from "@/lib/kp-repository";

export function KpHolidaysManager({ holidays, barangays }: { holidays: KpHolidayRecord[]; barangays: Array<{ id: string; name: string; active: boolean }> }) {
  const router = useRouter();
  const toast = useToast();
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [barangayId, setBarangayId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/kp/holidays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, name, barangayId: barangayId || null }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The holiday could not be saved.");
      toast.success("Holiday saved for advisory working-day calculations.");
      setDate(""); setName(""); setBarangayId(""); router.refresh();
    } catch (cause) { const message = cause instanceof Error ? cause.message : "The holiday could not be saved."; setError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/kp/holidays?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The holiday could not be removed.");
      toast.success("Holiday removed."); router.refresh();
    } catch (cause) { const message = cause instanceof Error ? cause.message : "The holiday could not be removed."; setError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      {error && <InsetNotice tone="danger"><p role="alert" className="text-[13px] text-[var(--danger-700)]">{error}</p></InsetNotice>}
      <section className="rounded-lg border border-border bg-tint-25 p-4">
        <h2 className="text-[15px] font-semibold"><LocalizedText>Add a holiday</LocalizedText></h2>
        <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Only the municipal office can configure holidays used by advisory working-day dates.</LocalizedText></p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div><Label htmlFor="holiday-date" required><LocalizedText>Date</LocalizedText></Label><Input id="holiday-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
          <div><Label htmlFor="holiday-name" required><LocalizedText>Name</LocalizedText></Label><Input id="holiday-name" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div><Label htmlFor="holiday-barangay"><LocalizedText>Applies to</LocalizedText></Label><select id="holiday-barangay" value={barangayId} onChange={(event) => setBarangayId(event.target.value)} className="form-control-size form-control-text mt-0 w-full rounded-md border border-border-strong bg-surface px-3"><option value=""><LocalizedText>All barangays</LocalizedText></option>{barangays.map((barangay) => <option key={barangay.id} value={barangay.id} disabled={!barangay.active && barangay.id !== barangayId}>{barangay.name}{!barangay.active ? " (inactive)" : ""}</option>)}</select></div>
        </div>
        <Button className="mt-3" size="sm" disabled={busy || !date || !name} onClick={save}><LocalizedText>Save holiday</LocalizedText></Button>
      </section>
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <h2 className="border-b border-border px-4 py-3 text-[15px] font-semibold"><LocalizedText>Configured holidays</LocalizedText></h2>
        {holidays.length === 0 ? <p className="px-4 py-5 text-[13px] text-text-muted"><LocalizedText>No holidays configured.</LocalizedText></p> : <ul className="divide-y divide-border">{holidays.map((holiday) => <li key={holiday.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><div className="flex-1"><p className="text-[14px] font-medium">{holiday.name}</p><p className="mt-1 text-[12.5px] text-text-secondary"><span className="tnum">{holiday.date}</span> · {holiday.barangayId ? barangays.find((barangay) => barangay.id === holiday.barangayId)?.name ?? holiday.barangayId : <LocalizedText>All barangays</LocalizedText>}</p></div><Button size="xs" variant="ghost" disabled={busy} onClick={() => remove(holiday.id)}><LocalizedText>Remove</LocalizedText></Button></li>)}</ul>}
      </section>
    </div>
  );
}
