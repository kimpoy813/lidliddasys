import type { ComplaintStatus } from "@/lib/types";

/**
 * Status is a small tinted chip with a dot. Low-chroma tint, saturated dot,
 * readable label — the standard editorial convention for record state.
 */
const statusStyles: Record<
  ComplaintStatus,
  { text: string; bg: string; border: string; dot: string }
> = {
  Submitted: {
    text: "var(--accent-700)",
    bg: "var(--accent-50)",
    border: "var(--accent-100)",
    dot: "var(--accent-500)",
  },
  // Under Review and Assigned used to be purple and teal. They are steps of
  // the same open-complaint progression the charts draw, so the badge, the
  // chart and the status diagram now agree: one status, one family.
  "Under Review": {
    text: "var(--accent-700)",
    bg: "var(--accent-100)",
    border: "var(--accent-200)",
    dot: "var(--accent-600)",
  },
  Assigned: {
    text: "var(--navy-700)",
    bg: "var(--tint-100)",
    border: "var(--tint-300)",
    dot: "var(--navy-700)",
  },
  // A hearing is an appointment, not progress the office has made, so it is the
  // one chip that stays on bare white with a steel rule: it reads as a date in
  // the calendar rather than as another shade of "being worked on". Steel is
  // the quiet half of the blue family (DESIGN.md), already used for the
  // walk-in series on the analytics page.
  "Hearing Scheduled": {
    text: "var(--steel-600)",
    bg: "var(--surface)",
    border: "var(--tint-300)",
    dot: "var(--steel-500)",
  },
  "In Progress": {
    text: "var(--warning-700)",
    bg: "var(--warning-50)",
    border: "var(--warning-200)",
    dot: "#DC9A0B",
  },
  Resolved: {
    text: "var(--success-700)",
    bg: "var(--success-50)",
    border: "var(--success-200)",
    dot: "#12A45C",
  },
  Closed: {
    text: "var(--gray-600)",
    bg: "var(--gray-100)",
    border: "var(--gray-200)",
    dot: "var(--gray-400)",
  },
  Rejected: {
    text: "var(--danger-700)",
    bg: "var(--danger-50)",
    border: "var(--danger-200)",
    dot: "var(--danger-600)",
  },
  Reopened: {
    text: "#9A4A07",
    bg: "#FFF6ED",
    border: "#FADDC0",
    dot: "#E07D22",
  },
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-[3px] text-[12.5px] font-medium leading-4 whitespace-nowrap"
      style={{
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
        aria-hidden="true"
      />
      {status === "Assigned" ? "Assigned (legacy)" : status}
    </span>
  );
}

export function ChannelLabel({ channel }: { channel: "Online" | "Walk-in" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-text-secondary">
      <span
        className="h-1 w-1 rounded-full bg-[var(--gray-300)]"
        aria-hidden="true"
      />
      {channel}
    </span>
  );
}

/**
 * Canonical chart colours for each status. Chart pages import this instead of
 * keeping private copies, so a status has one colour everywhere.
 */
export const STATUS_CHART_COLORS: Record<ComplaintStatus, string> = {
  // The open half of the lifecycle is one blue family, deepening as the record
  // moves toward resolution: light = just filed, darkest = being worked. That
  // reads as progress on a chart without needing a legend, and it keeps the
  // chart in the product's own palette instead of borrowing a purple and a
  // teal that appear nowhere else in the interface.
  //
  // The four end states keep their semantic colours, because they mean
  // something the reader already knows: green = done, grey = filed away,
  // red = refused. Recolouring those blue would make the chart prettier and
  // less true.
  //
  // Every value here is a token (see app/globals.css), and every one clears
  // 3:1 on white, which is the floor for a chart mark.
  Submitted: "var(--accent-400)",
  "Under Review": "var(--accent-600)",
  Assigned: "var(--navy-700)",
  // Steel, not another accent step: the hearing is the one stage where the
  // office waits on people rather than doing work, and it should not be
  // mistaken for a deeper shade of "in progress" on the donut.
  "Hearing Scheduled": "var(--steel-500)",
  "In Progress": "var(--info-600)",
  Resolved: "var(--success-600)",
  Closed: "var(--gray-400)",
  Rejected: "var(--danger-600)",
  Reopened: "var(--warning-700)",
};
