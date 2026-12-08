"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThumbsUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * Resolution feedback for residents. Records confirmation or reopening
 * against the complaint through the update API.
 */
export function ResolutionActions({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(status: "Resolved" | "In Progress") {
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
      setMessage(
        data.persisted
          ? status === "Resolved"
            ? "Thank you. The complaint has been confirmed as resolved."
            : "The complaint has been reopened. The barangay will review it again."
          : "Recorded for this session."
      );
      // Refresh so the status badge and timeline show the new stage.
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The update could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2.5">
        <Button
          size="sm"
          disabled={pending}
          onClick={() => submit("Resolved")}
        >
          <ThumbsUp size={14} aria-hidden="true" />
          <LocalizedText>Confirm Resolution
        </LocalizedText></Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            submit("In Progress")
          }
        >
          <RotateCcw size={14} aria-hidden="true" />
          <LocalizedText>Reopen Complaint
        </LocalizedText></Button>
      </div>
      {message && (
        <p className="mt-2.5 text-[12.5px] text-brand-green" role="status" aria-live="polite">
          <LocalizedText>{message}</LocalizedText>
        </p>
      )}
      {error && (
        <p className="mt-2.5 text-[12.5px] text-brand-red" role="alert">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}
    </div>
  );
}