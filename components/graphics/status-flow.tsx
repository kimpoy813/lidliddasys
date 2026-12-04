import type { ComplaintStatus } from "@/lib/types";

/**
 * Status flow.
 *
 * Shows the real state machine of a complaint record, because a resident needs
 * to know where their complaint can go next. Every state name here is one the
 * database actually uses.
 *
 * Built in HTML rather than SVG. The old drawing scaled a fixed 720-unit
 * viewBox into whatever column it was given: at 340px the captions rendered at
 * 6.4px, and because each was centred on its node the first and last were cut
 * off at the edge of the drawing. HTML cannot do that — every label keeps its
 * real size, wraps, and no longer has an edge to run past.
 *
 * Two layouts: one rail from `lg` up, where six stages fit side by side; a
 * vertical list below that. The branching outcomes are stated in words, since
 * a dashed curve cannot explain itself at any size.
 */
const tint = {
  line: "#C9D8EE",
  rail: "#2551B8",
  railSoft: "#A9C2E8",
  node: "#2551B8",
  nodeSoft: "#8FAFD6",
  text: "#101828",
  textMuted: "#59677B",
  success: "#067647",
  warning: "#B54708",
  danger: "#B42318",
};

type Stage = {
  status: ComplaintStatus;
  short: string;
  caption: string;
  color: string;
};

const live: Stage[] = [
  { status: "Submitted", short: "Submitted", caption: "You filed it", color: tint.rail },
  { status: "Under Review", short: "Under Review", caption: "Barangay validates", color: "#5925A8" },
  { status: "Assigned", short: "Assigned", caption: "Personnel named", color: "#0E5C72" },
  { status: "In Progress", short: "In Progress", caption: "Work is done", color: tint.warning },
  { status: "Resolved", short: "Resolved", caption: "You are asked", color: tint.success },
  { status: "Closed", short: "Closed", caption: "You confirmed", color: "#475467" },
];

export function StatusFlow({
  current,
  className = "",
}: {
  /** Optional: highlight where a particular record sits. */
  current?: ComplaintStatus;
  className?: string;
}) {
  const currentIndex = current ? live.findIndex((s) => s.status === current) : -1;

  return (
    <figure className={`w-full ${className}`}>
      <ol className="grid gap-0 lg:grid-cols-6 lg:gap-3">
        {live.map((stage, i) => {
          const isCurrent = i === currentIndex;
          const isPast = currentIndex >= 0 && i < currentIndex;
          const filled = isCurrent || isPast;
          return (
            <li
              key={stage.status}
              className="relative flex gap-3 pb-4 last:pb-0 lg:block lg:pb-0"
            >
              {/* Connector: vertical below lg, horizontal on the rail. */}
              {i < live.length - 1 && (
                <span
                  className="absolute left-[9px] top-5 bottom-0 w-px lg:hidden"
                  style={{ background: filled ? stage.color : tint.line, opacity: filled ? 0.4 : 1 }}
                  aria-hidden="true"
                />
              )}
              {i < live.length - 1 && (
                <span
                  className="absolute left-[26px] right-[-12px] top-[9px] hidden h-px lg:block"
                  style={{ background: filled ? stage.color : tint.line, opacity: filled ? 0.4 : 1 }}
                  aria-hidden="true"
                />
              )}
              {/* The dot is centred in the first line's line-box rather than
                  pushed down by a fixed margin, so it tracks the text size. */}
              <span
                className="relative z-10 flex h-[19px] w-[19px] shrink-0 items-center justify-center self-start rounded-full border-2 leading-none"
                style={{
                  borderColor: filled ? stage.color : tint.nodeSoft,
                  background: filled ? stage.color : "#FFFFFF",
                }}
                aria-hidden="true"
              >
                {isCurrent && <span className="h-[5px] w-[5px] rounded-full bg-white" />}
              </span>
              <div className="min-w-0 lg:mt-3">
                <p
                  className="text-[13.5px] leading-snug lg:text-[12.5px]"
                  style={{
                    color: isCurrent ? stage.color : tint.text,
                    fontWeight: isCurrent ? 700 : 600,
                  }}
                >
                  {stage.short}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-text-muted lg:text-[12px]">
                  {stage.caption}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-1.5 border-t border-border-tint pt-3 sm:grid-cols-2 sm:gap-4">
        <p className="text-[12.5px] leading-snug text-[#93370D]">
          <span className="font-semibold">Reopened</span> if the fix is not there
        </p>
        <p className="text-[12.5px] leading-snug text-[#912018]">
          <span className="font-semibold">Rejected</span> with a written reason, which ends the record
        </p>
      </div>

      <figcaption className="mt-3 text-[12px] text-text-muted">
        Each step is stamped with a time and the person who took it.
      </figcaption>
    </figure>
  );
}

/**
 * A compact version for tight spaces (sidebars, cards): a single segmented rail
 * with no labels, plus the current stage named underneath.
 */
export function StatusRail({ current }: { current: ComplaintStatus }) {
  const index = live.findIndex((s) => s.status === current);
  return (
    <div>
      <div className="flex items-center gap-1" aria-hidden="true">
        {live.map((stage, i) => (
          <span
            key={stage.status}
            className="h-1.5 flex-1 rounded-full"
            style={{
              background:
                index >= 0 && i <= index ? stage.color : "var(--tint-300)",
            }}
          />
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-text-muted">
        {index >= 0 ? (
          <>
            Stage <span className="tnum font-semibold text-text-primary">{index + 1}</span> of{" "}
            {live.length} · {live[index].short}
          </>
        ) : (
          "This record is outside the normal flow"
        )}
      </p>
    </div>
  );
}
