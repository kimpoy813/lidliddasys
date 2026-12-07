"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/field";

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
 * sure?" is a reflex; typing BA-XXXX-XXXX from the record in front of you is a
 * decision.
 */
export function DeleteComplaint({
  complaintId,
  trackingNumber,
}: {
  complaintId: string;
  trackingNumber: string;
}) {
  const router = useRouter();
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
        body: JSON.stringify({ confirmTrackingNumber: typed.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "The complaint could not be deleted.");
        return;
      }
      setOpen(false);
      router.push("/admin/complaints?deleted=1");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }

  const matches = typed.trim().toUpperCase() === trackingNumber.toUpperCase();

  return (
    <>
      <Button variant="outline-danger" size="sm" onClick={() => setOpen(true)}>
        <Trash2 size={14} aria-hidden="true" />
        Delete
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title="Delete this complaint?"
      >
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            This removes <span className="tnum font-semibold text-text-primary">{trackingNumber}</span>{" "}
            and its history permanently, including any timeline entries and
            notifications linked to it. This cannot be undone.
          </p>
          <p className="rounded-md border border-[var(--warning-200)] bg-warning-50 px-3 py-2.5 text-[14px] leading-relaxed text-[var(--warning-700)]">
            If the complaint is finished with, close or reject it instead — a
            record that is kept is evidence that the office acted.
          </p>
          <div>
            <Label htmlFor="confirm-tracking" required>
              Type the tracking number to confirm
            </Label>
            <Input
              id="confirm-tracking"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="tnum"
              placeholder={trackingNumber}
              autoComplete="off"
              aria-invalid={Boolean(typed) && !matches}
            />
          </div>
          {error && (
            <p role="alert" className="text-[14px] text-[var(--danger-700)]">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirm}
              disabled={pending || !matches}
            >
              {pending ? "Deleting…" : "Delete permanently"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
