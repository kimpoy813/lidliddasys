import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * Metric docket.
 *
 * One ruled grid — a single object, not a row of floating tiles. The label is
 * set in mono because it is a field caption on a form; the figure is set in
 * mono because it is a figure. Nothing here is a coloured badge.
 */
export function StatRow({
  children,
  columns = 6,
}: {
  children: ReactNode;
  columns?: 5 | 6;
}) {
  const cols =
    columns === 5
      ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5"
      : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6";
  return (
    <div
      className={`docket rounded-sm overflow-hidden border-border-tint ${cols}`}
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  detail,
  icon: Icon,
  accent = "blue",
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon?: LucideIcon;
  accent?: "blue" | "green" | "gold" | "red" | "navy";
}) {
  const accentColor = {
    blue: "text-[var(--accent-600)]",
    green: "text-[var(--success-600)]",
    gold: "text-[var(--gold-500)]",
    red: "text-[var(--stamp-600)]",
    navy: "text-[var(--navy-700)]",
  }[accent];

  return (
    <div className="border-b border-r border-border px-4 py-3.5 last:border-r-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r xl:border-b-0 xl:[&:nth-child(2n)]:border-r">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[10.5px] leading-tight tracking-[0.03em] text-text-muted">
          {label}
        </p>
        {Icon && (
          <Icon
            size={14}
            className={`${accentColor} shrink-0`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
      </div>
      <p className="docket-figure mt-2 text-[26px] text-text-primary">{value}</p>
      {detail && <p className="mt-1.5 truncate text-[11.5px] text-text-muted">{detail}</p>}
    </div>
  );
}
