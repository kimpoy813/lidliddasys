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
  "Under Review": {
    text: "#5925A8",
    bg: "#F4F0FE",
    border: "#E3D8FB",
    dot: "#7A45D4",
  },
  Assigned: {
    text: "#0E5C72",
    bg: "#EEF8FA",
    border: "#CBE9F0",
    dot: "#0E93B5",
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
      {status}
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
