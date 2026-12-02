import type { ComplaintStatus } from "@/lib/types";

const statusStyles: Record<ComplaintStatus, { text: string; bg: string }> = {
  Submitted: { text: "#2346A0", bg: "#EDF1FA" },
  "Under Review": { text: "#65469C", bg: "#F3EFFA" },
  Assigned: { text: "#17657A", bg: "#E8F4F7" },
  "In Progress": { text: "#8A570F", bg: "#FFF3D6" },
  Resolved: { text: "#28734A", bg: "#EAF5EE" },
  Closed: { text: "#526071", bg: "#EEF1F4" },
  Rejected: { text: "#B4232D", bg: "#FDEBEC" },
  Reopened: { text: "#9A5B12", bg: "#FFF3E0" },
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-sm px-2 py-[3px] text-[12px] font-medium leading-none whitespace-nowrap"
      style={{ color: style.text, backgroundColor: style.bg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: style.text }}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

export function ChannelLabel({ channel }: { channel: "Online" | "Walk-in" }) {
  return (
    <span className="text-[13px] text-text-secondary">
      {channel === "Online" ? "Online" : "Walk-in"}
    </span>
  );
}