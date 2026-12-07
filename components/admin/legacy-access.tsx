"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/field";

export function LegacyAccess({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const [action, setAction] = useState<"link" | "reissue">("link");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmReissue, setConfirmReissue] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (action === "reissue" && !confirmReissue) { setConfirmReissue(true); return; }
    setPending(true); setMessage(""); setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/legacy-access`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email, reason, verified }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update access.");
      setTrackingNumber(data.trackingNumber ?? ""); setCopyMessage("");
      setMessage(data.trackingNumber ? "The previous public tracking number no longer works." : data.message);
      setConfirmReissue(false); setVerified(false); setReason(""); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update access."); }
    finally { setPending(false); }
  }
  return (
    <details className="rounded-sm border border-border bg-surface p-5">
      <summary className="cursor-pointer text-[15px] font-semibold text-text-primary">Help a complainant access this record</summary>
      <p className="mt-3 text-[14px] text-text-secondary">Verify the complainant’s identity and authority through your office’s approved process before using either action. A name or old tracking number alone is not proof. Record the verification method, not identity-document numbers.</p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <fieldset className="space-y-2"><legend className="mb-2 text-[13.5px] font-medium">Action</legend>
          <label className="flex gap-2 text-[14px]"><input type="radio" checked={action === "link"} onChange={() => { setAction("link"); setMessage(""); setConfirmReissue(false); }} /> Link an unlinked complaint to a resident account</label>
          <label className="flex gap-2 text-[14px]"><input type="radio" checked={action === "reissue"} onChange={() => { setAction("reissue"); setMessage(""); setConfirmReissue(false); }} /> Reissue a private tracking number</label>
        </fieldset>
        {action === "link" && <div><Label htmlFor="legacy-email" required>Resident account email</Label><Input id="legacy-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>}
        <div><Label htmlFor="verification-method" required>How was identity verified?</Label><Textarea id="verification-method" value={reason} onChange={(e) => { setReason(e.target.value); setConfirmReissue(false); }} minLength={10} maxLength={500} required /></div>
        <Checkbox id="verified-identity" label="I verified the complainant’s identity and authority to access this record." checked={verified} onChange={(e) => { setVerified(e.target.checked); setConfirmReissue(false); }} required />
        {action === "reissue" && <p className="text-[13.5px] text-text-secondary">Reissuing immediately invalidates the previous public tracking number. The original reference remains searchable by staff.</p>}
        {action === "reissue" && confirmReissue && <div role="alert" className="rounded-sm border border-[var(--warning-200)] bg-warning-50 p-3 text-[14px] text-text-primary">Are you sure? The current tracking number will stop working immediately. Confirm below to issue a replacement.</div>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={pending}>{pending ? "Saving..." : action === "link" ? "Link account" : confirmReissue ? "Confirm reissue" : "Reissue tracking number"}</Button>
          {confirmReissue && <Button type="button" variant="secondary" onClick={() => setConfirmReissue(false)}>Cancel</Button>}
        </div>
        {trackingNumber && <div className="rounded-sm border border-border bg-surface-muted p-3"><p className="text-[14px] text-text-primary">New private tracking number: <strong className="break-all">{trackingNumber}</strong></p><p className="mt-1 text-[13.5px] text-text-secondary">Save and give this number securely to the verified complainant before leaving this page.</p><Button type="button" variant="secondary" className="mt-2" onClick={async () => { try { await navigator.clipboard.writeText(trackingNumber); setCopyMessage("Tracking number copied."); } catch { setCopyMessage("Could not copy. Select and copy the number above."); } }}>Copy tracking number</Button>{copyMessage && <p role="status" className="mt-2 text-[13.5px]">{copyMessage}</p>}</div>}
        {message && <p role="status" className="break-all text-[14px] text-[var(--success-700)]">{message}</p>}
        {error && <p role="alert" className="text-[14px] text-[var(--stamp-600)]">{error}</p>}
      </form>
    </details>
  );
}
