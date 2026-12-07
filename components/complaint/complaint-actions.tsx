"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, RefreshCw, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import type { Personnel } from "@/lib/types";

const statuses = [
  "Submitted",
  "Under Review",
  "Assigned",
  "Hearing Scheduled",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];

export function ComplaintActions({
  complaintId,
  personnel,
}: {
  complaintId: string;
  personnel: Personnel[];
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"assign" | "status" | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [personnelId, setPersonnelId] = useState("");
  const [status, setStatus] = useState("Under Review");
  /**
   * Reopening the dialog after choosing the hearing stage and cancelling left
   * the status field on "Hearing Scheduled", so the next ordinary status change
   * silently asked for a hearing date. The stage is reset each time the dialog
   * is dismissed for the same reason a form field is: the dialog is a fresh
   * action, not a resumed one.
   */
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

  async function submit(action: "assign" | "status" | "hearing") {
    setPending(true);
    setError("");
    const person = personnel.find((p) => p.id === personnelId);
    const asHearing = action === "hearing" || (action === "status" && callingHearing);
    if (asHearing && !hearingAt) {
      setError("Set the date and time the parties are asked to appear.");
      setPending(false);
      return;
    }
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "assign"
            ? { action, personnelId, personnelName: person?.name }
            : asHearing
              ? { action: "hearing", hearingAt, hearingWhere }
              : { action, status, remarks }
        ),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      setMessage(
        data.persisted
          ? action === "assign"
            ? `Assigned to ${person?.name}.`
            : asHearing
              ? `Hearing called for ${data.hearingAt} at ${data.hearingWhere}.`
              : `Status updated to ${status}.`
          : data.message
      );
      setDialog(null);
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
        <Button variant="secondary" size="sm" onClick={() => setDialog("assign")}>
          <UserPlus size={14} aria-hidden="true" />
          Assign personnel
        </Button>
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
          Call a hearing
        </Button>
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
          Update status
        </Button>
      </div>
      {message && (
        <p className="text-[13px] text-brand-green" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {error && (
        <p className="text-[13px] text-brand-red" role="alert">
          {error}
        </p>
      )}

      <Dialog
        open={dialog === "assign"}
        onClose={() => setDialog(null)}
        title="Assign personnel"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="assign-personnel" required>
              Personnel
            </Label>
            <Select
              id="assign-personnel"
              value={personnelId}
              onChange={(e) => setPersonnelId(e.target.value)}
            >
              <option value="">Select personnel</option>
              {personnel.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!personnelId || pending}
              onClick={() => submit("assign")}
            >
              {pending ? "Saving…" : "Assign"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "status"}
        onClose={() => {
          setDialog(null);
          setStatus("Under Review");
          setRemarks("");
          setError("");
        }}
        title="Update complaint status"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="update-status" required>
              New status
            </Label>
            <Select
              id="update-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          {callingHearing && (
            <div className="space-y-4 rounded-md border border-[var(--tint-300)] bg-tint-25 px-3.5 py-3">
              <p className="text-[14px] leading-relaxed text-text-secondary">
                Both the complainant and the persons named in the complaint are
                asked to appear. The date shows on the complainant&apos;s
                tracking page.
              </p>
              <div>
                <Label htmlFor="hearing-at" required>
                  Date and time
                </Label>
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
                  Venue
                </Label>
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
              Remarks
            </Label>
            <Textarea
              id="status-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add a short note about this update"
              className="min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={pending || (callingHearing && !hearingAt)}
              onClick={() => submit(callingHearing ? "hearing" : "status")}
            >
              {pending ? "Saving…" : callingHearing ? "Call hearing" : "Update status"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}