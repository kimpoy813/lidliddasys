"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { COMPLAINT_STATUSES, type ComplaintStatus } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";

/**
 * The stage a hearing is recorded under.
 *
 * "Hearing Scheduled" survives as a stored label because older records carry
 * it, and the hearing action still writes it so a summoned hearing is visible
 * in the register and in public tracking. It is not offered as a status here:
 * calling a hearing is its own action, with a date and a venue.
 */
const HEARING_STAGE = "In Progress";

/**
 * What each stage means, in the order the office works them.
 *
 * The list is the shared `COMPLAINT_STATUSES` array, not a private copy. This
 * dialog used to offer eight statuses — Closed, Rejected and Reopened among
 * them — while the API accepted exactly the four current stages, so three of
 * the options failed with "is not a status this system records" after the
 * clerk had already chosen them.
 */
const STAGE_HINT: Record<ComplaintStatus, string> = {
  Submitted: "Recorded as received, with no review recorded yet.",
  "Under Review": "The office is checking the details of the complaint.",
  "In Progress": "Work is underway and the case is not yet resolved.",
  Resolved: "The work is done. The resolution note is shown to the complainant.",
};

export function ComplaintActions({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const t = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"status" | "hearing">("status");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<ComplaintStatus>("Under Review");
  const [resolution, setResolution] = useState("");
  const [remarks, setRemarks] = useState("");
  const [hearingAt, setHearingAt] = useState("");
  const [hearingWhere, setHearingWhere] = useState("Barangay Hall, Session Room");

  const callingHearing = mode === "hearing";
  const resolving = !callingHearing && status === "Resolved";
  const missingResolution = resolving && resolution.trim().length === 0;
  const missingHearingDate = callingHearing && !hearingAt;
  const blocked = pending || missingResolution || missingHearingDate;

  function close() {
    setOpen(false);
    setError("");
    setStatus("Under Review");
    setResolution("");
    setRemarks("");
    setHearingAt("");
    setHearingWhere("Barangay Hall, Session Room");
  }

  async function submit() {
    if (blocked) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          callingHearing
            ? { action: "hearing", hearingAt, hearingWhere }
            : {
                action: "status",
                status,
                remarks,
                ...(status === "Resolved" ? { resolution: resolution.trim() } : {}),
              }
        ),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      // A response that says nothing was persisted is a failure, however it
      // is phrased: keep the dialog open with the reason instead of showing
      // it as a green success line and closing over unchanged data.
      if (data.persisted === false) {
        setError(data.message ?? t("The change could not be stored. Nothing was saved."));
        toast.error(data.message ?? t("The change could not be stored. Nothing was saved."));
        return;
      }
      toast.success(
        callingHearing
          ? t("Hearing called for {date} at {venue}.", {
              date: data.hearingAt,
              venue: data.hearingWhere,
            })
          : status === "Resolved"
            ? t("Resolved. The resolution note is now in the case record.")
            : t("Status updated to {status}.", { status: t(status) })
      );
      close();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The update could not be saved.");
      toast.error(e instanceof Error ? e.message : "The update could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {/* Calling a hearing records three things at once — when the parties
            must appear, where, and the stage the case moves to — so it has its
            own entry point rather than hiding in the status list. */}
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setMode("hearing");
            setError("");
            setOpen(true);
          }}
        >
          <CalendarClock size={14} aria-hidden="true" />
          <LocalizedText>Call a hearing</LocalizedText>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setMode("status");
            setError("");
            setOpen(true);
          }}
        >
          <MessageSquarePlus size={14} aria-hidden="true" />
          <LocalizedText>Update status</LocalizedText>
        </Button>
      </div>

      <Dialog
        open={open}
        onClose={close}
        title={callingHearing ? "Call a hearing" : "Update complaint status"}
      >
        <div className="space-y-4">
          {callingHearing ? (
            <>
              <p className="text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Both the complainant and the persons named in the complaint are
                asked to appear. The date and venue are printed on the case record.</LocalizedText>
              </p>
              <div>
                <Label htmlFor="hearing-at" required>
                  <LocalizedText>Date and time</LocalizedText>
                </Label>
                <Input
                  id="hearing-at"
                  type="datetime-local"
                  value={hearingAt}
                  onChange={(e) => setHearingAt(e.target.value)}
                  className="tnum"
                />
                <FieldHint>
                  <LocalizedText>Philippine time, as it appears on the notice</LocalizedText>
                </FieldHint>
              </div>
              <div>
                <Label htmlFor="hearing-where" required>
                  <LocalizedText>Venue</LocalizedText>
                </Label>
                <Input
                  id="hearing-where"
                  value={hearingWhere}
                  onChange={(e) => setHearingWhere(e.target.value)}
                />
                <FieldHint>
                  <LocalizedText
                    message="The case remains {stage}; the hearing is recorded separately as an event."
                    values={{ stage: HEARING_STAGE }}
                  />
                </FieldHint>
              </div>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="update-status" required>
                  <LocalizedText>Stage</LocalizedText>
                </Label>
                <Select
                  id="update-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                >
                  {COMPLAINT_STATUSES.map((option) => (
                    <option key={option} value={option} data-localize-option="true">
                      {option}
                    </option>
                  ))}
                </Select>
                <FieldHint>
                  <LocalizedText>{STAGE_HINT[status]}</LocalizedText>
                </FieldHint>
              </div>

              {resolving && (
                <div>
                  <Label htmlFor="status-resolution" required>
                    <LocalizedText>What was done</LocalizedText>
                  </Label>
                  <Textarea
                    id="status-resolution"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    aria-describedby="status-resolution-hint"
                    placeholder={t("For example: the canal was cleared by the barangay maintenance team on 12 December.")}
                    className="min-h-[96px]"
                  />
                  <FieldHint>
                    <span id="status-resolution-hint">
                      <LocalizedText>One or two sentences. This is the answer the complainant
                      reads, and it is kept in the case history.</LocalizedText>
                    </span>
                  </FieldHint>
                </div>
              )}

              {!resolving && (
                <div>
                  <Label htmlFor="status-remarks" optional>
                    <LocalizedText>Note for the record</LocalizedText>
                  </Label>
                  <Textarea
                    id="status-remarks"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder={t("What happened at this stage")}
                    className="min-h-[80px]"
                  />
                  <FieldHint>
                    <LocalizedText>Shown on the case timeline, not in public tracking</LocalizedText>
                  </FieldHint>
                </div>
              )}


            </>
          )}

          {error && (
            <InsetNotice tone="danger" className="px-3.5 py-3">
              <p role="alert" className="text-[14px] leading-relaxed text-[var(--danger-700)]">
                <LocalizedText>{error}</LocalizedText>
              </p>
            </InsetNotice>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3.5">
            <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
              <LocalizedText>Cancel</LocalizedText>
            </Button>
            <Button size="sm" disabled={blocked} onClick={submit}>
              {t(
                pending
                  ? "Saving…"
                  : callingHearing
                    ? "Call hearing"
                    : status === "Resolved"
                      ? "Mark as resolved"
                      : "Save update"
              )}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
