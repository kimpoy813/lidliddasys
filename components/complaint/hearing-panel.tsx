"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Ban, CheckCircle2, AlertTriangle } from "lucide-react";
import type { Hearing } from "@/lib/hearings";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatHearingDate, manilaInputValue } from "@/lib/hearing-format";
import { IconRow } from "@/components/ui/page";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


/**
 * Hearings on a case (spec §7).
 *
 * The panel does four things and refuses to do a fifth: schedule, reschedule,
 * record what happened, and cancel. It never writes a resolution, never moves
 * the complaint's status on its own, and never decides who was at fault — those
 * are the barangay's judgements, recorded elsewhere by a person who made them.
 */

const FIELD =
  "form-control-text mt-1 w-full rounded-sm border border-border-strong bg-surface px-3 text-text-primary focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25";
const LABEL = "block text-[12.5px] font-semibold text-text-primary";

const ATTENDANCE_OPTIONS = [
  "Both parties present",
  "Complainant present, respondent absent",
  "Respondent present, complainant absent",
  "Neither party present",
  "Only witnesses present",
] as const;

const STATUS_TONE: Record<string, string> = {
  Scheduled: "bg-accent-50 text-accent-800 border-accent-200",
  Rescheduled: "bg-warning-50 text-warning-700 border-warning-200",
  Conducted: "bg-success-50 text-success-700 border-success-200",
  Cancelled: "bg-danger-50 text-danger-700 border-danger-200",
};

export function HearingPanel({
  complaintId,
  hearings,
  readOnly,
}: {
  complaintId: string;
  hearings: Hearing[];
  /** True while an older release has no hearings table — never crash the case. */
  readOnly?: boolean;
}) {
  const router = useRouter();
  const t = useTranslation();
  const [mode, setMode] = useState<"none" | "schedule" | "conduct" | "cancel" | "reschedule">("none");
  const [target, setTarget] = useState<Hearing | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  const [when, setWhen] = useState("");
  const [duration, setDuration] = useState("60");
  const [venue, setVenue] = useState("Barangay Hall");
  const [purpose, setPurpose] = useState("First mediation conference");
  const [attendees, setAttendees] = useState("");
  const [outcome, setOutcome] = useState("");
  const [attendance, setAttendance] = useState("Both parties present");
  const [reason, setReason] = useState("");

  const live = hearings.filter((h) => h.status === "Scheduled" || h.status === "Rescheduled");

  function reset() {
    setMode("none");
    setTarget(undefined);
    setError("");
    setOutcome("");
    setReason("");
  }

  async function submit(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/hearings`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The hearing could not be saved.");
      }
      toast.success(
        action === "conduct"
          ? t("Hearing recorded.")
          : action === "cancel"
            ? t("Hearing cancelled.")
            : action === "reschedule"
              ? t("Hearing moved to the new date.")
              : t("Hearing scheduled."),
      );
      reset();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "A network error occurred.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-[52ch] text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>A hearing is an event during the case, not a stage of it. The barangay
          may hold as many as the case needs.
        </LocalizedText></p>
        {!readOnly && mode === "none" && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setMode("schedule");
              setTarget(undefined);
              setWhen("");
              setError("");
            }}
          >
            <CalendarPlus size={15} aria-hidden="true" />
            <LocalizedText>Schedule hearing
          </LocalizedText></Button>
        )}
      </div>

      {live.length > 0 && (
        <div className="mt-3 border-l-2 border-l-accent-400 bg-accent-50/60 px-3 py-2">
          <IconRow
            icon={<AlertTriangle size={14} aria-hidden="true" className="text-warning-700" />}
          >
            <p className="text-[14px] text-text-primary">
              <LocalizedText>Next hearing:</LocalizedText>{" "}
              <strong className="tnum">{formatHearingDate(live[0].hearingAt)}</strong> <LocalizedText>at</LocalizedText>{" "}
              {live[0].venue}<LocalizedText>.
            </LocalizedText></p>
          </IconRow>
        </div>
      )}

      {mode !== "none" && !readOnly && (
        <form
          className="mt-4 border border-border bg-[var(--gray-50)] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (mode === "schedule") {
              if (!when) return setError("Choose a date and a time.");
              submit("schedule", {
                hearingAt: new Date(when).toISOString(),
                durationMinutes: Number(duration),
                venue,
                purpose,
                attendees,
              });
            } else if (mode === "reschedule" && target) {
              if (!when) return setError("Choose the new date and time.");
              submit("reschedule", {
                hearingId: target.id,
                hearingAt: new Date(when).toISOString(),
                durationMinutes: Number(duration),
                venue,
                purpose,
                attendees,
              });
            } else if (mode === "conduct" && target) {
              submit("conduct", {
                hearingId: target.id,
                outcome,
                attendanceNote: attendance,
              });
            } else if (mode === "cancel" && target) {
              submit("cancel", { hearingId: target.id, cancellationReason: reason });
            }
          }}
        >
          <p className="text-[13px] font-semibold text-text-primary">
            <LocalizedText>
              {mode === "schedule"
                ? "New hearing"
                : mode === "reschedule"
                  ? "Move this hearing"
                  : mode === "conduct"
                    ? "Record the hearing"
                    : "Cancel this hearing"}
            </LocalizedText>
          </p>

          {(mode === "schedule" || mode === "reschedule") && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="hearing-when" className={LABEL}>
                  <LocalizedText>Date and time
                </LocalizedText></label>
                <input
                  id="hearing-when"
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className={`${FIELD} form-control-size`}
                  required
                />
                <p className="mt-1 text-[12px] text-text-muted">
                  <LocalizedText>Philippine time. The barangay cannot hold two hearings at once.
                </LocalizedText></p>
              </div>
              <div>
                <label htmlFor="hearing-duration" className={LABEL}>
                  <LocalizedText>Duration
                </LocalizedText></label>
                <select
                  id="hearing-duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className={`${FIELD} form-control-size`}
                >
                  {[30, 45, 60, 90, 120].map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {t("{minutes} minutes", { minutes })}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hearing-venue" className={LABEL}>
                  <LocalizedText>Venue
                </LocalizedText></label>
                <input
                  id="hearing-venue"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  maxLength={120}
                  className={`${FIELD} form-control-size`}
                />
              </div>
              <div>
                <label htmlFor="hearing-purpose" className={LABEL}>
                  <LocalizedText>Purpose
                </LocalizedText></label>
                <input
                  id="hearing-purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  maxLength={160}
                  className={`${FIELD} form-control-size`}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="hearing-attendees" className={LABEL}>
                  <LocalizedText>Attendees </LocalizedText><span className="font-normal text-text-muted"><LocalizedText>(optional)</LocalizedText></span>
                </label>
                <input
                  id="hearing-attendees"
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                  placeholder={t("Complainant, respondent, witnesses, barangay tanod")}
                  maxLength={240}
                  className={`${FIELD} form-control-size`}
                />
              </div>
            </div>
          )}

          {mode === "conduct" && (
            <div className="mt-3 grid gap-3">
              <div>
                <label htmlFor="hearing-attendance" className={LABEL}>
                  <LocalizedText>Attendance
                </LocalizedText></label>
                <select
                  id="hearing-attendance"
                  value={attendance}
                  onChange={(e) => setAttendance(e.target.value)}
                  className={`${FIELD} form-control-size`}
                >
                  {ATTENDANCE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{t(option)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hearing-outcome" className={LABEL}>
                  <LocalizedText>What happened
                </LocalizedText></label>
                <textarea
                  id="hearing-outcome"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  className={`${FIELD} py-2`}
                  placeholder={t("The barangay asked the parties to…")}
                  required
                />
                <p className="mt-1 text-[12px] text-text-muted">
                  <LocalizedText>Describe what was discussed and agreed. This does not change the
                  complaint&apos;s status.
                </LocalizedText></p>
              </div>
            </div>
          )}

          {mode === "cancel" && (
            <div className="mt-3">
              <label htmlFor="hearing-reason" className={LABEL}>
                <LocalizedText>Reason for cancelling
              </LocalizedText></label>
              <textarea
                id="hearing-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                maxLength={400}
                className={`${FIELD} py-2`}
                required
              />
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 border-l-2 border-l-danger-600 bg-danger-50 px-3 py-2 text-[13px] text-danger-700">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              <LocalizedText>
                {busy ? "Saving…" : mode === "conduct" ? "Record hearing" : mode === "cancel" ? "Cancel hearing" : "Save hearing"}
              </LocalizedText>
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={reset} disabled={busy}>
              <LocalizedText>Discard
            </LocalizedText></Button>
          </div>
        </form>
      )}

      {hearings.length === 0 ? (
        <p className="mt-4 border border-dashed border-border-strong px-4 py-6 text-center text-[13px] text-text-muted">
          <LocalizedText>No hearings have been called for this complaint.
        </LocalizedText></p>
      ) : (
        <ol className="mt-4 space-y-3">
          {hearings.map((hearing) => (
            <li key={hearing.id} className="border border-border bg-surface p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="tnum text-[14px] font-semibold text-text-primary">
                  {formatHearingDate(hearing.hearingAt)}
                </p>
                <span
                  className={`inline-flex items-center border px-2 py-0.5 text-[12px] font-medium ${
                    STATUS_TONE[hearing.status] ?? "border-border bg-tint-25 text-text-secondary"
                  }`}
                >
                  <LocalizedText>{hearing.status}</LocalizedText>
                </span>
              </div>
              <p className="mt-1 text-[13.5px] text-text-primary">
                {hearing.purpose} <LocalizedText>· </LocalizedText>{hearing.venue}
              </p>
              {hearing.attendees && (
                <p className="mt-0.5 text-[13px] text-text-secondary">{hearing.attendees}</p>
              )}
              {hearing.outcome && (
                <p className="mt-2 border-t border-border pt-2 text-[14px] leading-relaxed text-text-secondary">
                  <span className="font-medium text-text-primary"><LocalizedText>Outcome: </LocalizedText></span>
                  {hearing.outcome}
                  {hearing.attendanceNote && (
                    <>
                      {" ("}
                      {(ATTENDANCE_OPTIONS as readonly string[]).includes(hearing.attendanceNote)
                        ? <LocalizedText>{hearing.attendanceNote}</LocalizedText>
                        : hearing.attendanceNote}
                      )
                    </>
                  )}
                </p>
              )}
              {hearing.cancellationReason && (
                <p className="mt-2 border-t border-border pt-2 text-[14px] leading-relaxed text-danger-700">
                  <LocalizedText>Cancelled: </LocalizedText>{hearing.cancellationReason}
                </p>
              )}
              {hearing.rescheduledFromId && (
                <p className="mt-1 text-[12px] text-text-muted">
                  <LocalizedText>This hearing replaced an earlier date.
                </LocalizedText></p>
              )}

              {!readOnly && hearing.status !== "Conducted" && hearing.status !== "Cancelled" && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("conduct");
                      setTarget(hearing);
                      setOutcome("");
                      setError("");
                    }}
                    className="touch-target-compact inline-flex items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-text-primary hover:bg-tint-25"
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <LocalizedText>Record outcome
                  </LocalizedText></button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reschedule");
                      setTarget(hearing);
                      setWhen(manilaInputValue(hearing.hearingAt));
                      setDuration(String(hearing.durationMinutes));
                      setVenue(hearing.venue);
                      setPurpose(hearing.purpose);
                      setError("");
                    }}
                    className="touch-target-compact inline-flex items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-text-primary hover:bg-tint-25"
                  >
                    <CalendarPlus size={13} aria-hidden="true" />
                    <LocalizedText>Reschedule
                  </LocalizedText></button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("cancel");
                      setTarget(hearing);
                      setError("");
                    }}
                    className="touch-target-compact inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-[12.5px] font-medium text-danger-700 hover:bg-danger-50"
                  >
                    <Ban size={13} aria-hidden="true" />
                    <LocalizedText>Cancel
                  </LocalizedText></button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
