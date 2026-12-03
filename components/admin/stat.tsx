import type { ReactNode } from "react";

/**
 * Figures are presented as a ruled ledger: ruled columns on the page ground,
 * label above, number beneath. No tiles, no icons, no coloured backplates.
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
      ? "sm:grid-cols-2 xl:grid-cols-4"
      : columns === 5
        ? "sm:grid-cols-3 xl:grid-cols-5"
        : "sm:grid-cols-3 xl:grid-cols-6";
  return (
    <div
      className={`grid grid-cols-2 border-t-2 border-brand-navy bg-surface ${cols}`}
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  detail,
  last,
}: {
  label: string;
  value: string | number;
  detail?: string;
  /** Suppresses the right divider on the final column. */
  last?: boolean;
}) {
  return (
    <div
      className={`border-b border-border px-4 py-4 sm:border-b-0 ${
        last ? "" : "sm:border-r"
      }`}
    >
      <p className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.07em] text-text-secondary">
        {label}
      </p>
      <p className="tnum mt-1.5 font-heading text-[26px] font-semibold leading-none text-brand-navy">
        {value}
      </p>
      {detail && <p className="mt-1.5 text-[12.5px] text-text-muted">{detail}</p>}
    </div>
  );
}
