import type { ReactNode } from "react";

/**
 * A panel that holds a chart.
 *
 * Ledger sets the title on a ruled head band, the chart on the sheet below,
 * and the conclusion in one plain sentence above the plot. A graphic alone is
 * not readable by a screen reader and the surrounding figures do not state the
 * conclusion, so every panel carries this. (ui-ux-pro-max `screen-reader-summary`.)
 */
export function ChartPanel({
  title,
  description,
  action,
  summary,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  summary?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-sm border border-border border-t-2 border-t-[var(--accent-600)] bg-surface ${className}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border bg-tint-25 px-5 pb-3 pt-3.5">
        <div>
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-text-primary">{title}</h2>
          {description && (
            <p className="mt-0.5 text-[12px] text-text-muted">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-5">
        {summary && (
          <p className="mb-4 border-l-2 border-[var(--gold-500)] pl-3 text-[13.5px] leading-relaxed text-text-secondary">
            <span className="sr-only">Chart summary: </span>
            {summary}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

export const chartColors = {
  blue: "var(--accent-600)",
  navy: "var(--navy-800)",
  blueMuted: "var(--accent-300)",
  gold: "var(--gold-500)",
  green: "var(--success-600)",
  slate: "var(--ink-400)",
  red: "var(--stamp-600)",
  grid: "var(--border)",
  axis: "var(--text-muted)",
};

export const tooltipStyle = {
  contentStyle: {
    backgroundColor: "var(--surface)",
    border: "1px solid var(--border-strong)",
    borderRadius: "2px",
    fontSize: "13px",
    padding: "8px 12px",
    boxShadow: "var(--shadow-lg)",
    fontFamily: "var(--font-mono)",
  },
  labelStyle: {
    color: "var(--text-primary)",
    fontWeight: 600,
    marginBottom: "4px",
  },
  itemStyle: {
    color: "var(--text-secondary)",
    padding: 0,
  },
};

export function ChartLegend({
  items,
}: {
  items: Array<{ label: string; color: string; value?: number | string }>;
}) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.label} className="flex items-center justify-between gap-3 text-[12.5px]">
          <span className="flex items-center gap-2 text-text-secondary">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[1px]"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            {item.label}
          </span>
          {item.value !== undefined && (
            <span className="num font-medium text-text-primary">{item.value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
