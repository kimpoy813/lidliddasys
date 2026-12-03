import type { ComplaintStatus } from "@/lib/types";

/**
 * Status is shown as a squared stamped label rather than a  pill with
 * a dot. The border carries the colour, the fill stays quiet.
 */
const statusStyles: Record<ComplaintStatus, { text: string; bg: string; border: string }> = {
  Submitted: { text: "#1F3566", bg: "#EDF0F6", border: "#C3CCDD" },
  "Under Review": { text: "#4B3D77", bg: "#F0EDF6", border: "#CEC6DE" },
  Assigned: { text: "#1D5A68", bg: "#EAF1F3", border: "#C2D6DB" },
  "In Progress": { text: "#7A5312", bg: "#F7F1E1", border: "#DFCFA6" },
  Resolved: { text: "#2C5D45", bg: "#EAEFE9", border: "#C2D3C6" },
  Closed: { text: "#5C5C55", bg: "#F1F0EB", border: "#D6D4CC" },
  Rejected: { text: "#8E2B2B", bg: "#F6E9E8", border: "#DDBFBD" },
  Reopened: { text: "#8A5A14", bg: "#F8F2E4", border: "#E2D2AC" },
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center border px-2 py-[3px] text-[11px] font-semibold uppercase leading-[1.35] tracking-[0.055em] whitespace-nowrap"
      style={{
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      {status}
    </span>
  );
}

export function ChannelLabel({ channel }: { channel: "Online" | "Walk-in" }) {
  return <span className="text-[13px] text-text-secondary">{channel}</span>;
}
