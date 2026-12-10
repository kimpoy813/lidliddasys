import type { ComplaintStatus } from "@/lib/types";
import { STATUS_CHART_COLORS } from "@/components/ui/status-badge";
import { LocalizedText } from "@/components/i18n/language-provider";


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
 * Two layouts: one rail from `lg` up, where the four stages fit side by side; a
 * vertical list below that. The branching outcomes are stated in words, since
 * a dashed curve cannot explain itself at any size.
 */
const tint = {
  // Tokens, not raw hexes. `railSoft` and `nodeSoft` were one-off blues
  // (var(--accent-300), var(--tint-400)) that sat between the accent steps and matched none of
  // them; they are now the ramp's own light steps.
  line: "var(--border-tint)",
  rail: "var(--accent-600)",
  railSoft: "var(--accent-300)",
  node: "var(--accent-600)",
  nodeSoft: "var(--tint-400)",
  text: "var(--text-primary)",
  textMuted: "var(--text-muted)",
  success: "var(--success-600)",
  warning: "var(--warning-600)",
  danger: "var(--danger-600)",
};

type Stage = {
  status: ComplaintStatus;
  short: string;
  caption: string;
  color: string;
};

/**
 * The stages of a live complaint, in order.
 *
 * The colour of each stage comes from `STATUS_CHART_COLORS`, the same map the
 * admin charts and the status badge read. Before this, a status had three
 * different colours depending on where you looked: "Under Review" was royal
 * blue in a table, purple in a chart and teal in this diagram. One status, one
 * colour — otherwise the legend is teaching three languages at once.
 */
const live: Stage[] = [
  { status: "Submitted", short: "Submitted", caption: "You filed it", color: STATUS_CHART_COLORS.Submitted },
  { status: "Under Review", short: "Under Review", caption: "Barangay validates", color: STATUS_CHART_COLORS["Under Review"] },
  { status: "In Progress", short: "In Progress", caption: "Case marked in progress", color: STATUS_CHART_COLORS["In Progress"] },
  { status: "Resolved", short: "Resolved", caption: "Resolution recorded", color: STATUS_CHART_COLORS.Resolved },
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
                  background: filled ? stage.color : "var(--surface)",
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
                  <LocalizedText>{stage.short}</LocalizedText>
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-text-muted lg:text-[12px]">
                  <LocalizedText>{stage.caption}</LocalizedText>
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-1.5 border-t border-border-tint pt-3 sm:grid-cols-2 sm:gap-4">
        <p className="text-[12.5px] leading-snug text-[var(--warning-700)]">
          <span className="font-semibold"><LocalizedText>Reopened</LocalizedText></span> <LocalizedText>by a linked resident if the concern persists
        </LocalizedText></p>
        <p className="text-[12.5px] leading-snug text-[var(--danger-700)]">
          <span className="font-semibold"><LocalizedText>Rejected</LocalizedText></span> <LocalizedText>is a legacy label; contact the office for case details
        </LocalizedText></p>
      </div>

      <figcaption className="mt-3 text-[12px] leading-relaxed text-text-muted">
        <LocalizedText>Status changes create dated entries. Public tracking shows available status/date entries, not actor names or case notes.
      </LocalizedText></figcaption>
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
            <LocalizedText>Stage </LocalizedText><span className="tnum font-semibold text-text-primary">{index + 1}</span> <LocalizedText>of</LocalizedText>{" "}
            {live.length} <LocalizedText>· </LocalizedText><LocalizedText>{live[index].short}</LocalizedText>
          </>
        ) : (
          <LocalizedText>This record is outside the normal flow</LocalizedText>
        )}
      </p>
    </div>
  );
}
