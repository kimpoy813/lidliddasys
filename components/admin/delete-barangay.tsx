"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { Barangay } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { RowActionButton } from "@/components/admin/row-action-button";
import { useToast } from "@/components/ui/toast";

/** Permanently delete an inactive retired barangay after explicit confirmation. */
export function DeleteBarangayButton({ barangay }: { barangay: Barangay }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const matches = typed.trim() === barangay.name;

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError("");
  }

  function openDialog() {
    setTyped("");
    setError("");
    setOpen(true);
  }

  async function confirm() {
    if (pending || !matches) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/barangays/${encodeURIComponent(barangay.id)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmName: typed }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "The barangay could not be deleted.");
        toast.error(json.error ?? "The barangay could not be deleted.");
        return;
      }
      toast.success(`${barangay.name} removed from the participating list.`);
      setOpen(false);
      setTyped("");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <RowActionButton
        label={`Delete retired barangay ${barangay.name}`}
        icon={Trash2}
        tone="danger"
        tipSide="end"
        onClick={openDialog}
      />
      <Dialog open={open} onClose={close} title={`Delete ${barangay.name}?`}>
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>
              This permanently deletes the inactive retired barangay and its dependent
              historical records, including linked complaints, ordinances, accounts,
              personnel, KP/IDR cases, hearings, referrals, and other related rows.
            </LocalizedText>
          </p>
          <InsetNotice tone="warning" className="px-3.5 py-3">
            <p className="text-[13px] leading-5 text-[var(--warning-700)]">
              <LocalizedText>
                Active barangays and unrelated records are not targets. This action cannot
                be undone in BaraAction; deployment backups, if configured, are handled
                separately.
              </LocalizedText>
            </p>
          </InsetNotice>
          <div>
            <Label htmlFor="confirm-barangay-name" required>
              <LocalizedText>Type the barangay name to confirm</LocalizedText>
            </Label>
            <Input
              id="confirm-barangay-name"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder={barangay.name}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(typed) && !matches}
              aria-describedby="confirm-barangay-name-help"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <p id="confirm-barangay-name-help" className="text-[12.5px] text-text-muted">
                <LocalizedText>Enter the name exactly as shown in the directory.</LocalizedText>
              </p>
              <button
                type="button"
                onClick={() => setTyped(barangay.name)}
                className="text-[12.5px] font-medium text-accent-700 underline decoration-accent-300 underline-offset-2 hover:decoration-accent-600"
              >
                <LocalizedText>Use the name above</LocalizedText>
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-[14px] text-[var(--danger-700)]">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
              <LocalizedText>Cancel</LocalizedText>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirm}
              disabled={pending || !matches}
            >
              <LocalizedText>{pending ? "Deleting…" : "Delete barangay"}</LocalizedText>
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
