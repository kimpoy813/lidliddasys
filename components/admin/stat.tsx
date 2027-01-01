import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Metric row. Each figure is its own card with a tinted icon chip.
 */
export function StatRow({
  children,
  columns = 6,
}: {
  children: ReactNode;
  columns?: 4 | 5 | 6;
}) {
  const cols =
    columns === 4
      ? "grid-cols-2 lg:grid-cols-4"
      : columns === 5
      ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5"
      : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6";
  return (
    <div className={`grid gap-3 sm:gap-4 ${cols}`}>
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
  const tile = {
    blue: "bg-accent-100 text-accent-700",
    green: "bg-success-50 text-brand-green",
    gold: "bg-[var(--warning-50)] text-[var(--warning-700)]",
    red: "bg-danger-50 text-brand-red",
    navy: "bg-tint-100 text-text-secondary",
  }[accent];

  return (
    <div className="surface-panel min-w-0 p-4 sm:p-[18px]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-semibold leading-tight text-text-secondary"><LocalizedText>{label}</LocalizedText></p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${tile}`}>
            <Icon size={17} strokeWidth={2} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="tnum mt-2.5 font-heading text-[30px] font-bold leading-none tracking-[-0.035em] text-text-primary">
        {value}
      </p>
      {detail && <p className="mt-2 break-words text-[12px] leading-snug text-text-muted"><LocalizedText>{detail}</LocalizedText></p>}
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

  const cls = `block surface-panel p-4 shadow-xs transition-colors hover:border-accent-300 ${className}`;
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
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
