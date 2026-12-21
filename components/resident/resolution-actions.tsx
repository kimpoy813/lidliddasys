"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThumbsUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";

/**
 * The resident's answer to a recorded resolution.
 *
 * This is the only place a resident closes the loop, so it says what each
 * choice does instead of leaving two bare buttons. The labels are sentence
 * case like every other control in the product, and both controls lock while a
 * response is in flight — previously each button waited only on its own state,
 * and a fast double click could send a confirmation and a reopening at once.
 */
export function ResolutionActions({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const t = useTranslation();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(status: "Resolved" | "In Progress") {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/resolution`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      // "Recorded for this session" after a non-persisted response reads as
      // success while the server kept nothing. Treat it as the failure it is;
      // the buttons unlock in `finally` so the resident can retry.
      if (data.persisted === false) {
        setError(t("Your response could not be saved. Nothing was recorded — please try again."));
        toast.error(t("Your response could not be saved. Nothing was recorded — please try again."));
        return;
      }
      toast.success(
        status === "Resolved"
          ? t("Thank you. The complaint is confirmed as resolved.")
          : t("The complaint has been reopened. The barangay will review it again.")
      );
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The update could not be saved.");
      toast.error(e instanceof Error ? e.message : "The update could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 rounded-md border border-[var(--success-200)] bg-surface px-4 py-3.5">
      <p className="text-[13.5px] font-semibold text-text-primary">
        <LocalizedText>Was the problem fixed?</LocalizedText>
      </p>
      <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
        <LocalizedText>Confirming closes the case. Reopening sends it back to the barangay if the
        problem is still there.</LocalizedText>
      </p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <Button size="sm" disabled={pending} onClick={() => submit("Resolved")}>
          <ThumbsUp size={14} aria-hidden="true" />
          <LocalizedText>Confirm resolution</LocalizedText>
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() => submit("In Progress")}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <LocalizedText>Reopen complaint</LocalizedText>
        </Button>
      </div>
      {error && (
        <p className="mt-2.5 text-[12.5px] font-medium text-brand-red" role="alert">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}
    </div>
  );
}
