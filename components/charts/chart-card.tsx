import type { ReactNode } from "react";

export function ChartPanel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-surface border border-border rounded-sm ${className}`}>
      <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 border-b border-border">
        <div>
          <h2 className="font-heading text-[18px] font-bold text-brand-navy">{title}</h2>
          {description && (
            <p className="mt-0.5 text-[14px] text-text-secondary">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export const chartColors = {
  blue: "#2346A0",
  navy: "#10184A",
  blueMuted: "#7691CA",
  gold: "#D2A52C",
  green: "#28734A",
  slate: "#8995A8",
  red: "#B4232D",
  grid: "#ECEFF3",
  axis: "#64748B",
};

export const tooltipStyle = {
  contentStyle: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #DDE2E9",
    borderRadius: "2px",
    fontSize: "13px",
    padding: "8px 12px",
    boxShadow: "0 2px 6px rgba(16,24,74,0.08)",
  },
  labelStyle: {
    color: "#182230",
    fontWeight: 600,
    marginBottom: "4px",
  },
  itemStyle: {
    color: "#526071",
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
        <li key={item.label} className="flex items-center justify-between gap-3 text-[14.5px]">
          <span className="flex items-center gap-2 text-text-secondary">
            <span
              className="h-2.5 w-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            {item.label}
          </span>
          {item.value !== undefined && (
            <span className="tnum font-medium text-text-primary">{item.value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}