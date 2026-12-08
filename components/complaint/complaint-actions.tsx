"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


const statuses = [
  "Submitted",
  "Under Review",
  "Hearing Scheduled",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];

/**
 * The actions available on a case: move its stage, or call a hearing.
 *
 * Legacy Assigned records remain readable, but cannot be selected for new
 * status changes. Staff may move an existing record to a current stage.
 */
export function ComplaintActions({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const t = useTranslation();
  const [dialog, setDialog] = useState<"status" | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Under Review");
  const [remarks, setRemarks] = useState("");
  const [hearingAt, setHearingAt] = useState("");
  const [hearingWhere, setHearingWhere] = useState("Barangay Hall, Session Room");

  /**
   * A hearing is never just a status. Picking "Hearing Scheduled" from the
   * status list routes through the same action as the dedicated button, so the
   * date and venue are captured either way — a record that says a meeting was
   * called but not when is the one thing both parties cannot use.
   */
  const callingHearing = status === "Hearing Scheduled";

  function resetAndClose() {
    setDialog(null);
    setStatus("Under Review");
    setRemarks("");
    setError("");
  }

  async function submit() {
    setPending(true);
    setError("");
    if (callingHearing && !hearingAt) {
      setError("Set the date and time the parties are asked to appear.");
      setPending(false);
      return;
    }
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          callingHearing
            ? { action: "hearing", hearingAt, hearingWhere }
            : { action: "status", status, remarks }
        ),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      setMessage(
        data.persisted
          ? callingHearing
            ? t("Hearing called for {date} at {venue}.", {
                date: data.hearingAt,
                venue: data.hearingWhere,
              })
            : t("Status updated to {status}.", { status: t(status) })
          : data.message
      );
      setDialog(null);
      setStatus("Under Review");
      setRemarks("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The update could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {/*
          The meeting stage gets its own button as well as its place in the
          status list, because calling a hearing is a different act from moving
          a record along: three things are recorded at once (the stage, when the
          parties must appear, and where). The button opens the same dialog with
          that stage already chosen, so there is one form for both routes.
        */}
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setStatus("Hearing Scheduled");
            setDialog("status");
          }}
        >
          <CalendarClock size={14} aria-hidden="true" />
          <LocalizedText>Call a hearing
        </LocalizedText></Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            // Explicit: the previous action may have preset the hearing stage.
            setStatus("Under Review");
            setDialog("status");
          }}
        >
          <RefreshCw size={14} aria-hidden="true" />
          <LocalizedText>Update status
        </LocalizedText></Button>
      </div>
      {message && (
        <p className="text-[13px] text-brand-green" role="status" aria-live="polite">
          <LocalizedText>{message}</LocalizedText>
        </p>
      )}
      {error && (
        <p className="text-[13px] text-brand-red" role="alert">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}

      <Dialog
        open={dialog === "status"}
        onClose={resetAndClose}
        title="Update complaint status"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="update-status" required>
              <LocalizedText>New status
            </LocalizedText></Label>
            <Select
              id="update-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} value={s} data-localize-option="true">
                  {s}
                </option>
              ))}
            </Select>
          </div>
          {callingHearing && (
            <div className="space-y-4 rounded-md border border-[var(--tint-300)] bg-tint-25 px-3.5 py-3">
              <p className="text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Both the complainant and the persons named in the complaint are
                asked to appear. The date shows on the complainant&apos;s
                tracking page.
              </LocalizedText></p>
              <div>
                <Label htmlFor="hearing-at" required>
                  <LocalizedText>Date and time
                </LocalizedText></Label>
                <Input
                  id="hearing-at"
                  type="datetime-local"
                  value={hearingAt}
                  onChange={(e) => setHearingAt(e.target.value)}
                  className="tnum"
                />
              </div>
              <div>
                <Label htmlFor="hearing-where" required>
                  <LocalizedText>Venue
                </LocalizedText></Label>
                <Input
                  id="hearing-where"
                  value={hearingWhere}
                  onChange={(e) => setHearingWhere(e.target.value)}
                />
              </div>
            </div>
          )}
          <div>
            <Label htmlFor="status-remarks" optional>
              <LocalizedText>Remarks
            </LocalizedText></Label>
            <Textarea
              id="status-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add a short note about this update"
              className="min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={resetAndClose}>
              <LocalizedText>Cancel
            </LocalizedText></Button>
            <Button
              size="sm"
              disabled={pending || (callingHearing && !hearingAt)}
              onClick={submit}
            >
              {t(pending ? "Saving…" : callingHearing ? "Call hearing" : "Update status")}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
