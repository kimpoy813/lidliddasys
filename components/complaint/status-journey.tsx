import { normalizeStatus } from "@/lib/types";

/**
 * The four-stage journey of a complaint, as a compact stepper.
 *
 * A resident reads a status chip as "where is it now"; the journey answers the
 * question they actually bring — "how far along is it, and what is left".
 * Legacy labels map through `normalizeStatus`, so a record filed under an
 * earlier release still sits at the right stage.
 */
const STAGES = ["Submitted", "Under Review", "In Progress", "Resolved"] as const;

const stageLabel: Record<(typeof STAGES)[number], string> = {
  Submitted: "Filed",
  "Under Review": "Under review",
  "In Progress": "In progress",
  Resolved: "Resolved",
};

export function StatusJourney({ status, className = "" }: { status: string; className?: string }) {
  const current = normalizeStatus(status);
  const idx = STAGES.indexOf(current);
  return (
    <ol
      className={`flex items-center ${className}`}
      aria-label={`Progress: stage ${idx + 1} of 4, ${stageLabel[current]}`}
    >
      {STAGES.map((stage, i) => {
        const done = i < idx;
        const active = i === idx;
        return (
          <li key={stage} className="flex min-w-0 flex-1 items-center" aria-current={active ? "step" : undefined}>
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                done
                  ? "bg-[var(--success-600)]"
                  : active
                    ? "bg-[var(--accent-600)] ring-2 ring-[var(--accent-100)]"
                    : "bg-[var(--gray-300)]"
              }`}
              aria-hidden="true"
            />
            {i < STAGES.length - 1 && (
              <span
                className={`mx-1 h-px min-w-2 flex-1 ${done ? "bg-[var(--success-600)]" : "bg-[var(--gray-200)]"}`}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
