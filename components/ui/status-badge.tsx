import type { ComplaintStatus } from "@/lib/types";

/**
 * Status.
 *
 * Ledger prints a status as an outlined tag, not a filled pill: a records
 * office marks a state with a rule and a word. The colour is in the rule and
 * the word only, so a row of tags never turns into a row of coloured blocks.
 *
 * The open half of the life cycle is one marine progression, deepening as the
 * record moves toward resolution, so the tag, the chart and the timeline agree.
 * The four end states keep their semantic rule: settled (green), filed away
 * (ink), refused (stamp), reopened (attention).
 */
const statusStyles: Record<
  ComplaintStatus,
  { text: string; border: string; dot: string; bg: string }
> = {
  Submitted: {
    text: "var(--accent-700)",
    border: "var(--accent-300)",
    dot: "var(--accent-400)",
    bg: "var(--accent-50)",
  },
  "Under Review": {
    text: "var(--accent-700)",
    border: "var(--accent-400)",
    dot: "var(--accent-600)",
    bg: "var(--accent-100)",
  },
  Assigned: {
    text: "var(--navy-700)",
    border: "var(--accent-300)",
    dot: "var(--navy-700)",
    bg: "var(--tint-25)",
  },
  // A hearing is a date on which the office waits for two other people, not
  // work the office has done. It takes the quiet steel family so it never
  // reads as a deeper step of "in progress".
  "Hearing Scheduled": {
    text: "var(--steel-600)",
    border: "var(--tint-300)",
    dot: "var(--steel-500)",
    bg: "var(--surface)",
  },
  "In Progress": {
    text: "var(--accent-900)",
    border: "var(--navy-700)",
    dot: "var(--navy-700)",
    bg: "var(--accent-200)",
  },
  Resolved: {
    text: "var(--success-700)",
    border: "var(--success-200)",
    dot: "var(--success-600)",
    bg: "var(--success-50)",
  },
  Closed: {
    text: "var(--ink-600)",
    border: "var(--border-strong)",
    dot: "var(--ink-400)",
    bg: "var(--paper-50)",
  },
  Rejected: {
    text: "var(--stamp-700)",
    border: "var(--stamp-200)",
    dot: "var(--stamp-600)",
    bg: "var(--stamp-50)",
  },
  Reopened: {
    text: "var(--warning-700)",
    border: "var(--warning-200)",
    dot: "var(--warning-600)",
    bg: "var(--warning-50)",
  },
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-[2px] text-[11.5px] font-semibold leading-4 whitespace-nowrap"
      style={{
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0"
        style={{ backgroundColor: style.dot }}
        aria-hidden="true"
      />
      {status === "Assigned" ? "Assigned (legacy)" : status}
    </span>
  );
}

export function ChannelLabel({ channel }: { channel: "Online" | "Walk-in" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-text-secondary">
      <span
        className="h-px w-3 bg-[var(--ink-400)]"
        aria-hidden="true"
      />
      {channel}
    </span>
  );
}

/**
 * Canonical chart colours for each status. Chart pages import this instead of
 * keeping private copies, so a status has one colour everywhere, and every
 * value clears 3:1 on the sheet as a data mark.
 */
export const STATUS_CHART_COLORS: Record<ComplaintStatus, string> = {
  Submitted: "var(--accent-300)",
  "Under Review": "var(--accent-500)",
  Assigned: "var(--navy-700)",
  "Hearing Scheduled": "var(--steel-500)",
  "In Progress": "var(--navy-600)",
  Resolved: "var(--success-600)",
  Closed: "var(--ink-400)",
  Rejected: "var(--stamp-600)",
  Reopened: "var(--warning-600)",
};
