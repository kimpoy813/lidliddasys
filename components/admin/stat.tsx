import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Metric strip. One bordered surface, divided by hairlines — a single object,
 * not a row of floating tiles. The icon is a quiet affordance, never a badge.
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
      className={`grid overflow-hidden rounded-lg border border-border-strong bg-surface shadow-xs ${cols}`}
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
    blue: "text-accent-500",
    green: "text-brand-green",
    gold: "text-[var(--warning-600)]",
    red: "text-brand-red",
    navy: "text-text-secondary",
  }[accent];

  return (
    <div className="border-b border-r border-border px-4 py-3.5 last:border-r-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r xl:border-b-0 xl:[&:nth-child(2n)]:border-r">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium leading-tight text-text-secondary"><LocalizedText>{label}</LocalizedText></p>
        {Icon && (
          <Icon
            size={14}
            className={`${accentColor} shrink-0 opacity-70`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
      </div>
      <p className="tnum mt-2 font-heading text-[27px] font-semibold leading-none tracking-[-0.025em] text-text-primary">
        {value}
      </p>
      {detail && <p className="mt-1.5 truncate text-[12px] text-text-muted"><LocalizedText>{detail}</LocalizedText></p>}
    </div>
  );
}
