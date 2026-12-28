import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * A labelled horizontal meter for shares and rates (resolution rate, uptake,
 * quota). One thin track, one fill, no gradients — the figure itself carries
 * the emphasis, the bar only locates it between zero and the whole.
 */
const fills: Record<string, string> = {
  green: "bg-[var(--success-500)]",
  blue: "bg-[var(--accent-500)]",
  gold: "bg-[var(--warning-500)]",
  red: "bg-[var(--danger-500)]",
  navy: "bg-[var(--text-secondary)]",
};

export function ProgressBar({
  value,
  total,
  tone = "green",
  label,
  className = "",
}: {
  value: number;
  total: number;
  tone?: "green" | "blue" | "gold" | "red" | "navy";
  label?: string;
  className?: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className={className}>
      {label && (
        <div className="mb-1 flex items-center justify-between gap-2 text-[12px] leading-tight">
          <span className="font-medium text-text-secondary"><LocalizedText>{label}</LocalizedText></span>
          <span className="tnum font-semibold text-text-primary">{pct}%</span>
        </div>
      )}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gray-200)]"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label ?? "Progress"}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-150 motion-reduce:transition-none ${fills[tone] ?? fills.green}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
