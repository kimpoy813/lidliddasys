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
    <div className="relative border-b border-r border-border px-4 py-3.5 last:border-r-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r xl:border-b-0 xl:[&:nth-child(2n)]:border-r before:absolute before:left-0 before:top-0 before:h-[2px] before:w-full before:opacity-0 transition-opacity group-hover:before:opacity-100">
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

/**
 * Standalone metric card for dashboards that want a larger, self-contained
 * figure with an icon tile and an optional delta line. Built on the same token
 * ramp as `Stat`, so the two sit together without clashing.
 */
export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = "blue",
  href,
  className = "",
}: {
  label: string;
  value: string | number;
  detail?: ReactNode;
  icon?: LucideIcon;
  accent?: "blue" | "green" | "gold" | "red" | "navy";
  href?: string;
  className?: string;
}) {
  const tile = {
    blue: "bg-accent-50 text-accent-700",
    green: "bg-success-50 text-brand-green",
    gold: "bg-[var(--warning-50)] text-[var(--warning-700)]",
    red: "bg-danger-50 text-brand-red",
    navy: "bg-tint-100 text-text-secondary",
  }[accent];

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium leading-tight text-text-secondary"><LocalizedText>{label}</LocalizedText></p>
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${tile}`}>
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="tnum mt-3 font-heading text-[30px] font-semibold leading-none tracking-[-0.025em] text-text-primary">
        {value}
      </p>
      {detail && <div className="mt-2 text-[12.5px] leading-snug text-text-muted">{detail}</div>}
    </>
  );

  const cls = `block rounded-lg border border-border bg-surface p-4 shadow-xs transition-colors hover:border-accent-300 ${className}`;
  return href ? (
    <LinkHref href={href} className={cls}>
      {body}
    </LinkHref>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function LinkHref({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
