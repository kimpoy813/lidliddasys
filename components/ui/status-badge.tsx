import { isLegacyStatus, normalizeStatus, type ComplaintStatus } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Status is a small tinted chip with a dot. Low-chroma tint, saturated dot,
 * readable label — the standard editorial convention for record state.
 */
const statusStyles: Record<
  ComplaintStatus,
  { text: string; bg: string; border: string; dot: string }
> = {
  // The open half of the life cycle is one blue progression deepening as the
  // record is worked, so the badge, the chart and the tracking bar agree.
  // "In Progress" is the only step that leaves the blue family: it means the
  // office is actively acting, which the gold-adjacent warning step signals.
  Submitted: {
    text: "var(--accent-700)",
    bg: "var(--accent-50)",
    border: "var(--accent-100)",
    dot: "var(--accent-400)",
  },
  "Under Review": {
    text: "var(--accent-700)",
    bg: "var(--accent-100)",
    border: "var(--accent-200)",
    dot: "var(--accent-600)",
  },
  "In Progress": {
    text: "var(--warning-700)",
    bg: "var(--warning-50)",
    border: "var(--warning-200)",
    dot: "var(--warning-600)",
  },
  Resolved: {
    text: "var(--success-700)",
    bg: "var(--success-50)",
    border: "var(--success-200)",
    dot: "var(--success-600)",
  },
};

/** A chip for a value a historical timeline entry recorded. */
const legacyStyles: Record<string, { text: string; bg: string; border: string; dot: string }> = {
  Assigned: {
    text: "var(--accent-700)",
    bg: "var(--tint-100)",
    border: "var(--tint-300)",
    dot: "var(--accent-700)",
  },
  "Hearing Scheduled": {
    text: "var(--info-700)",
    bg: "var(--info-50)",
    border: "var(--info-200)",
    dot: "var(--info-600)",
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
    text: "var(--warning-700)",
    bg: "var(--warning-50)",
    border: "var(--warning-200)",
    dot: "var(--warning-600)",
  },
};

/**
 * A status chip.
 *
 * `status` is either one of the four current stages or a label an earlier
 * release stored. The words are always the record's own words — a history that
 * says "Rejected" must keep saying so — but the colour follows the rest of this
 * component's ladder rather than the normalised stage. Normalising the colour
 * too made a record filed as `Rejected` render in the success green of
 * `Resolved`, which told a resident their complaint had been fixed when it had
 * been declined. Legacy values therefore keep their own tone and wording.
 */
export function StatusBadge({ status }: { status: string }) {
  if (isLegacyStatus(status)) return <LegacyStatusChip status={status} />;
  const style = statusStyles[normalizeStatus(status)] ?? statusStyles.Submitted;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[12px] font-semibold leading-4 whitespace-nowrap"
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
      <LocalizedText>{status}</LocalizedText>
    </span>
  );
}

/**
 * A chip for a status a *timeline entry* recorded. Historical values keep their
 * original wording, because the history is a record of what happened, not a
 * view that can be rewritten.
 */
export function LegacyStatusChip({ status }: { status: string }) {
  // An unrecognised string is a record nobody can place, not a current stage:
  // a neutral chip says "this exists and is not one of ours" without guessing.
  // (Delegating back to StatusBadge would also recurse forever, because the
  // badge sends every historical label here in the first place.)
  const style = legacyStyles[status] ?? {
    text: "var(--text-secondary)",
    bg: "var(--gray-100)",
    border: "var(--gray-200)",
    dot: "var(--gray-400)",
  };
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[12px] font-semibold leading-4 whitespace-nowrap"
      style={{ color: style.text, backgroundColor: style.bg, borderColor: style.border }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
        aria-hidden="true"
      />
      <LocalizedText>{status}</LocalizedText>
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
      <LocalizedText>{channel}</LocalizedText>
    </span>
  );
}

/**
 * Canonical chart colours for each status. Chart pages import this instead of
 * keeping private copies, so a status has one colour everywhere.
 */
export const STATUS_CHART_COLORS: Record<string, string> = {
  // Four stages, one reading direction: light = just filed, deepest = resolved.
  // "In Progress" is the single step that leaves the blue family, because it is
  // the only one where the office is actively acting.
  Submitted: "var(--accent-400)",
  "Under Review": "var(--accent-600)",
  "In Progress": "var(--warning-600)",
  Resolved: "var(--success-600)",
  // Historical values, kept so a chart of an older database still renders.
  Assigned: "var(--accent-700)",
  "Hearing Scheduled": "var(--info-600)",
  Closed: "var(--gray-400)",
  Rejected: "var(--danger-600)",
  Reopened: "var(--warning-700)",
};

/** Chart colour for any status string, current or historical. */
export function statusChartColor(status: string): string {
  return STATUS_CHART_COLORS[status] ?? STATUS_CHART_COLORS[normalizeStatus(status)] ?? "var(--gray-400)";
}
