import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function StatRow({
  children,
  columns = 6,
}: {
  children: ReactNode;
  columns?: 5 | 6;
}) {
  return (
    <div
      className={`bg-surface border border-border rounded-lg grid grid-cols-2 sm:grid-cols-3 ${
        columns === 5 ? "xl:grid-cols-5" : "xl:grid-cols-6"
      } divide-x divide-y xl:divide-y-0 divide-border`}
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
    blue: "text-brand-blue",
    green: "text-brand-green",
    gold: "text-[#D2A52C]",
    red: "text-brand-red",
    navy: "text-brand-navy",
  }[accent];

  return (
    <div className="px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-medium text-text-muted leading-snug">{label}</p>
        {Icon && <Icon size={15} className={`${accentColor} shrink-0`} strokeWidth={1.75} aria-hidden="true" />}
      </div>
      <p className="tnum mt-1.5 text-[26px] font-semibold leading-none text-text-primary">
        {value}
      </p>
      {detail && <p className="mt-1.5 text-[11.5px] text-text-muted">{detail}</p>}
    </div>
  );
}