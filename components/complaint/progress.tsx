import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Info,
} from "lucide-react";
import { normalizeStatus, type ComplaintStatus } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";
import { Heading } from "@/components/ui/heading";

/**
 * The resident's plain-language progress panel.
 *
 * The stages are the four the office works in. A record can also carry a label
 * from an earlier release (`Rejected`, `Closed`, `Hearing Scheduled`), and that
 * is where this panel used to go wrong: it compared the stored string against
 * the four stages, found no match, and drew "Work is underway" for a complaint
 * the barangay had already declined. The stage is now normalised, and the two
 * settled labels get an outcome line of their own.
 */
const STAGES: { stage: ComplaintStatus; label: string }[] = [
  { stage: "Submitted", label: "Submitted" },
  { stage: "Under Review", label: "Under review" },
  { stage: "In Progress", label: "In progress" },
  { stage: "Resolved", label: "Resolved" },
];

const NEXT_STEP: Record<ComplaintStatus, string> = {
  Submitted: "The barangay will review the details, usually within a few working days.",
  "Under Review":
    "The barangay is validating the details and deciding the next step.",
  "In Progress":
    "Work is underway. A resolution will be recorded once the concern is addressed.",
  Resolved:
    "The concern has been addressed. The recorded resolution is below.",
};

export function ComplaintProgress({
  status,
  hearingAt,
  nextHearingDate,
  hasResolution,
  updatedAt,
}: {
  /** The stored status, which may be a label from an earlier release. */
  status: string;
  hearingAt?: string;
  /** The next scheduled hearing, already formatted for reading. */
  nextHearingDate?: string;
  /** Whether the office wrote a resolution note the resident can read. */
  hasResolution?: boolean;
  /** The last recorded update, shown beside the heading. */
  updatedAt?: string;
}) {
  const stage = normalizeStatus(status);
  const stageIndex = STAGES.findIndex((s) => s.stage === stage);
  const declined = status === "Rejected";
  const closed = status === "Closed";

  // The fourth step says what actually happened: a declined complaint did reach
  // the end of the process, but not the end the word "Resolved" promises.
  const finalLabel = declined
    ? "Not accepted"
    : closed
      ? "Closed"
      : STAGES[3].label;

  const nextStep = declined
    ? "The barangay recorded that it could not accept this complaint. Call the barangay office to ask for the recorded reason."
    : closed
      ? "The case is recorded as closed. Call the barangay office if you need details."
      : stage === "Resolved" && !hasResolution
        ? "The barangay marked this as resolved. Call the barangay office for the details of the work done."
        : stage === "In Progress" && (hearingAt || nextHearingDate)
          ? "A hearing has been called: you and the other party are asked to appear before the barangay. The date is shown in the case details below."
          : NEXT_STEP[stage];

  return (
    <section
      className="overflow-hidden rounded-lg border border-border bg-surface"
      aria-labelledby="complaint-progress-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <Heading as="h2" variant="panel" id="complaint-progress-heading">
          <LocalizedText>Progress</LocalizedText>
        </Heading>
        {updatedAt && (
          <span className="text-[13px] text-text-secondary">
            <LocalizedText>Last updated </LocalizedText>
            <span className="tnum">{updatedAt}</span>
          </span>
        )}
      </div>

      <ol className="grid gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((item, index) => {
          const reached = index <= stageIndex;
          const current = index === stageIndex;
          const isFinal = index === 3;
          const declinedFinal = isFinal && declined;
          return (
            <li key={item.stage} className="flex items-start gap-2.5 sm:block">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                  current
                    ? declinedFinal
                      ? "bg-[var(--danger-600)] text-white ring-4 ring-[var(--danger-200)]"
                      : "bg-primary text-white ring-4 ring-tint-200"
                    : reached
                      ? "bg-tint-200 text-accent-700"
                      : "border border-border bg-surface text-text-faint"
                }`}
                aria-hidden="true"
              >
                {reached && !current ? (
                  <CheckCircle2 size={15} />
                ) : current ? (
                  declinedFinal ? (
                    <AlertCircle size={15} />
                  ) : (
                    index + 1
                  )
                ) : (
                  <CircleDashed size={13} />
                )}
              </span>
              <span
                className={`mt-0.5 block text-[13.5px] leading-snug sm:mt-2 ${
                  current
                    ? declinedFinal
                      ? "font-semibold text-[var(--danger-700)]"
                      : "font-semibold text-accent-700"
                    : reached
                      ? "text-text-secondary"
                      : "text-text-muted"
                }`}
              >
                <LocalizedText>{isFinal ? finalLabel : item.label}</LocalizedText>
                {current && (
                  <span className="ml-1.5 font-normal text-text-muted">
                    <LocalizedText>(current)</LocalizedText>
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="border-t border-border-tint bg-tint-50 px-5 py-4">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-accent-700">
          {stage === "Resolved" ? (
            <CheckCircle2 size={13} aria-hidden="true" />
          ) : hearingAt || nextHearingDate ? (
            <CalendarClock size={13} aria-hidden="true" />
          ) : (
            <Info size={13} aria-hidden="true" />
          )}
          <LocalizedText>
            {stage === "Resolved" ? "Action needed from you" : "What happens next"}
          </LocalizedText>
        </p>
        <p className="mt-1 text-[14px] leading-relaxed text-text-primary">
          <LocalizedText>{nextStep}</LocalizedText>
        </p>
        {nextHearingDate && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-text-secondary">
            <CalendarClock size={13} aria-hidden="true" />
            <LocalizedText>Next hearing </LocalizedText>
            <span className="tnum font-medium">{nextHearingDate}</span>
          </p>
        )}
      </div>
    </section>
  );
}
