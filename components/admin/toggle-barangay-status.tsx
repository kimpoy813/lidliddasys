"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleOff } from "lucide-react";
import type { Barangay } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { RowActionButton } from "@/components/admin/row-action-button";
import { useToast } from "@/components/ui/toast";

/** Change only the directory status; existing complaints and accounts stay linked. */
export function ToggleBarangayStatusButton({ barangay }: { barangay: Barangay }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const nextActive = !barangay.active;
  const action = nextActive ? "Make active" : "Make inactive";

  function close() {
    if (pending) return;
    setOpen(false);
    setError("");
  }

  async function updateStatus() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/barangays/${encodeURIComponent(barangay.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "Could not update the barangay status.");
        toast.error(json.error ?? "Could not update the barangay status.");
        return;
      }
      // Confirm after the server answers, before the dialog closes: closing
      // and refreshing alone left no visible trace that anything happened.
      toast.success(nextActive ? `${barangay.name} is now active.` : `${barangay.name} is now inactive.`);
      setOpen(false);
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
        label={`${action} ${barangay.name}`}
        icon={nextActive ? CheckCircle2 : CircleOff}
        tone={nextActive ? "primary" : "danger"}
        tipSide="end"
        disabled={pending}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      />
      <Dialog open={open} onClose={close} title={`${action} ${barangay.name}?`}>
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>
              {nextActive
                ? "This makes the barangay available for new complaints and account assignments. Existing records and their links will not change."
                : "This stops new complaints and account assignments for the barangay. Existing complaints, accounts, and historical records will remain linked."}
            </LocalizedText>
          </p>
          <InsetNotice tone={nextActive ? "info" : "warning"} className="px-3.5 py-3">
            <p className="text-[13px] leading-5 text-text-secondary">
              <LocalizedText>
                {nextActive
                  ? "You can make it inactive again later if it should no longer accept new records."
                  : "You can make it active again later. This action does not delete the barangay or its history."}
              </LocalizedText>
            </p>
          </InsetNotice>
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
              variant={nextActive ? "primary" : "destructive"}
              size="sm"
              onClick={updateStatus}
              disabled={pending}
            >
              <LocalizedText>{pending ? "Saving…" : action}</LocalizedText>
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
