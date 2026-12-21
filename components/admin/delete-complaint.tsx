"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { trackingKey } from "@/lib/tracking-format";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";


/**
 * Delete a complaint record.
 *
 * Only the municipal office sees this, and only for a record it could actually
 * remove — a complaint that has been heard, acted on, evidenced or closed is
 * part of the office's account of what happened, and the way to finish with it
 * is Rejected or Closed, not deletion. Showing a disabled button with no reason
 * would just invite a support call, so the control is not rendered at all when
 * the record is not deletable; the page decides.
 *
 * The confirmation asks for the tracking number rather than a yes/no. "Are you
 * sure?" is a reflex; typing the number from the record in front of you is a
 * decision.
 *
 * The typed value is compared through `trackingKey`, not by raw string
 * equality. Numbers issued before the current format (`BA-2026-0001`) contain
 * characters the new alphabet excludes, and an office copy may be transcribed
 * without the dashes — neither of those is a mismatch a person can see, so
 * neither may block the deletion.
 *
 * There is also a direct "Use the number above" action. The requirement is that
 * the operator confirms deliberately, not that they prove they can retype; when
 * the number on screen cannot be reproduced — a printout, a screenshot, a phone
 * keyboard that case-folds — the dialog must still be completable.
 */
export function DeleteComplaint({
  complaintId,
  trackingNumber,
}: {
  complaintId: string;
  trackingNumber: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError("");
  }

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const res = await fetch(`/api/complaints/${complaintId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmTrackingNumber: trackingNumber }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "The complaint could not be deleted.");
        toast.error(json.error ?? "The complaint could not be deleted.");
        return;
      }
      toast.success(`Complaint ${trackingNumber} deleted.`);
      setOpen(false);
      router.push("/admin/complaints");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }

  const matches = trackingKey(typed) === trackingKey(trackingNumber);

  return (
    <>
      <Button variant="outline-danger" size="sm" onClick={() => setOpen(true)}>
        <Trash2 size={14} aria-hidden="true" />
        <LocalizedText>Delete
      </LocalizedText></Button>

      <Dialog
        open={open}
        onClose={close}
        title="Delete this complaint?"
      >
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>This removes </LocalizedText><span className="tnum font-semibold text-text-primary">{trackingNumber}</span>{" "}
            <LocalizedText>and its case details and timeline from active records. A deletion
            audit entry is written. Complaints with a hearing, recorded actions,
            evidence, or a concluded status are not eligible for deletion.
            Existing in-system
            notifications may remain without a complaint link. This cannot be
            undone in BaraAction; deployment backups, if configured, are handled
            separately.
          </LocalizedText></p>
          <InsetNotice tone="warning" className="px-3.5 py-3">
            <p className="text-[14px] leading-relaxed text-[var(--warning-700)]">
              <LocalizedText>If the complaint is finished with, update it to Resolved with a note
              describing what was done instead — a record that is kept is evidence that the
              office acted. Deleting is for a filing made in error.</LocalizedText>
            </p>
          </InsetNotice>
          <div>
            <Label htmlFor="confirm-tracking" required>
              <LocalizedText>Type the tracking number to confirm
            </LocalizedText></Label>
            <Input
              id="confirm-tracking"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="tnum"
              placeholder={trackingNumber}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              aria-invalid={Boolean(typed) && !matches}
              aria-describedby="confirm-tracking-help"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <p id="confirm-tracking-help" className="text-[12.5px] text-text-muted">
                <LocalizedText>Dashes and capitals are optional.
              </LocalizedText></p>
              <button
                type="button"
                onClick={() => setTyped(trackingNumber)}
                className="text-[12.5px] font-medium text-accent-700 underline decoration-accent-300 underline-offset-2 hover:decoration-accent-600"
              >
                <LocalizedText>Use the number above
              </LocalizedText></button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-[14px] text-[var(--danger-700)]">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
              <LocalizedText>Cancel
            </LocalizedText></Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirm}
              disabled={pending || !matches}
            >
              <LocalizedText>{pending ? "Deleting…" : "Delete record"}</LocalizedText>
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
