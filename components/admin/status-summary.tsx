import Link from "next/link";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * A compact status summary strip for record registers. Each tile shows a count
 * and links to the matching filter, so the overview answers "how many are
 * waiting on me" without opening a chart. The active group is highlighted.
 */
export interface StatusSummaryItem {
  key: string;
  label: string;
  count: number;
  /** Tailwind text colour token for the figure, e.g. "text-accent-700". */
  tone?: string;
  href: string;
}

export function StatusSummary({
  items,
  activeKey,
  totalLabel,
  totalCount,
  totalHref,
}: {
  items: StatusSummaryItem[];
  activeKey?: string;
  totalLabel?: string;
  totalCount?: number;
  totalHref?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {totalLabel && totalCount !== undefined && (
        <Link
          href={totalHref ?? "#"}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors ${
            !activeKey
              ? "border-navy-800 bg-navy-800 text-white"
              : "border-border bg-surface text-text-secondary hover:border-accent-300 hover:text-accent-700"
          }`}
        >
          <span className="tnum font-semibold">{totalCount}</span>
          <span><LocalizedText>{totalLabel}</LocalizedText></span>
        </Link>
      )}
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors ${
              active
                ? "border-navy-800 bg-navy-800 text-white"
                : "border-border bg-surface text-text-secondary hover:border-accent-300 hover:text-accent-700"
            }`}
          >
            <span className={`tnum font-bold ${active ? "text-white" : (item.tone ?? "text-text-primary")}`}>{item.count}</span>
            <span><LocalizedText>{item.label}</LocalizedText></span>
          </Link>
        );
      })}
    </div>
  );
}
