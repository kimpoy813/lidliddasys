import type { ReactNode } from "react";
import { LocalizedText } from "@/components/i18n/language-provider";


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
  /**
   * What the chart says, in one sentence of plain language. A graphic alone is
   * not readable by a screen reader and the surrounding figures do not state
   * the conclusion, so every panel carries this. (ui-ux-pro-max `screen-reader-summary`.)
   */
  summary?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-lg border border-border bg-surface shadow-xs ${className}`}>
      <div className="flex items-start justify-between gap-4 border-b border-border-tint bg-tint-50 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>{title}</LocalizedText></h2>
          {description && (
            <p className="on-tint-muted mt-0.5 text-[12.5px]"><LocalizedText>{description}</LocalizedText></p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-5">
        {summary && (
          // Visible, not sr-only: on a narrow screen the chart loses labels
          // first, and the sentence is the only thing still stating the point.
          <p className="mb-4 border-l-2 border-[var(--border-tint)] pl-3 text-[14px] leading-relaxed text-text-secondary">
            <span className="sr-only"><LocalizedText>Chart summary: </LocalizedText></span>
            {summary}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

export const chartColors = {
  // Every series colour is a token, so a chart can never drift from the
  // interface it sits in. `blueMuted` was a raw #84ADFF that appears nowhere
  // else in the product; it is now the first structural step of the accent
  // ramp, which is what "a lighter blue" is supposed to mean here.
  blue: "var(--accent-600)",
  navy: "var(--navy-800)",
  blueMuted: "var(--accent-400)",
  gold: "var(--warning-600)",
  green: "var(--success-600)",
  slate: "var(--gray-400)",
  red: "var(--danger-600)",
  grid: "var(--tint-100)",
  axis: "var(--text-muted)",
};

export const tooltipStyle = {
  contentStyle: {
    backgroundColor: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    fontSize: "13px",
    padding: "8px 12px",
    boxShadow: "var(--shadow-lg)",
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
              className="h-2.5 w-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <LocalizedText>{item.label}</LocalizedText>
          </span>
          {item.value !== undefined && (
            <span className="tnum font-medium text-text-primary">{item.value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}