"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThumbsUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Resolution feedback for residents. Records confirmation or reopening
 * against the complaint through the update API.
 */
export function ResolutionActions({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(status: "Closed" | "Reopened", text: string) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", status, remarks: text }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      setMessage(
        data.persisted
          ? status === "Closed"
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
          onClick={() => submit("Closed", "Complainant confirmed the resolution.")}
        >
          <ThumbsUp size={14} aria-hidden="true" />
          Confirm Resolution
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            submit("Reopened", "Complainant reported that the issue persists after resolution.")
          }
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reopen Complaint
        </Button>
      </div>
      {message && (
        <p className="mt-2.5 text-[12.5px] text-brand-green" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-2.5 text-[12.5px] text-brand-red" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}