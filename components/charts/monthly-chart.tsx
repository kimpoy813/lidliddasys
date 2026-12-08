"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { chartColors, tooltipStyle } from "./chart-card";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


export function MonthlyFrequencyChart({
  data,
}: {
  data: Array<{ month: string; online: number; walkIn: number }>;
}) {
  const t = useTranslation();
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={(value: string) => {
              const [month, year] = String(value).split(" ");
              return `${t(month)} ${year ?? ""}`.trim();
            }}
            tick={{ fontSize: 11, fill: chartColors.axis }}
            tickLine={false}
            axisLine={{ stroke: chartColors.grid }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: chartColors.axis }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip {...tooltipStyle} />
          <Legend
            iconType="plainline"
            wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
          />
          <Line
            type="monotone"
            dataKey="online"
            name={t("Online")}
            stroke={chartColors.blue}
            strokeWidth={2}
            dot={{ r: 3, fill: chartColors.blue, strokeWidth: 0 }}
            isAnimationActive
            animationDuration={700}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="walkIn"
            name={t("Walk-in")}
            stroke={chartColors.gold}
            strokeWidth={2}
            dot={{ r: 3, fill: chartColors.gold, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({
  data,
}: {
  data: Array<{ category: string; count: number }>;
}) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <ul className="space-y-3">
      {data.map((row) => (
        <li key={row.category}>
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-text-secondary truncate">{row.category}</span>
            <span className="tnum font-medium text-text-primary shrink-0">{row.count}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-md bg-tint-100 overflow-hidden">
            <div
              className="h-full rounded-md bg-brand-blue"
              style={{ width: `${(row.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BarangayBarChart({
  data,
}: {
  data: Array<{ barangay: string; total: number }>;
}) {
  const max = Math.max(...data.map((d) => d.total), 1);
  return (
    <ul className="space-y-2.5">
      {data
        .filter((d) => d.total > 0)
        .sort((a, b) => b.total - a.total)
        .map((row) => (
          <li key={row.barangay} className="flex items-center gap-3">
            <span className="w-[104px] shrink-0 text-[13px] text-text-secondary truncate">
              {row.barangay}
            </span>
            <div className="flex-1 h-2.5 rounded-md bg-tint-100 overflow-hidden">
              <div
                className="h-full rounded-md bg-brand-blue"
                style={{ width: `${(row.total / max) * 100}%` }}
              />
            </div>
            <span className="tnum w-5 text-right text-[13px] font-medium text-text-primary">
              {row.total}
            </span>
          </li>
        ))}
    </ul>
  );
}

export function StatusDonut({
  data,
}: {
  data: Array<{ status: string; count: number; color: string }>;
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0">
        <svg width="140" height="140" viewBox="0 0 140 140" aria-hidden="true" focusable="false">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--gray-100)" strokeWidth="18" />
          {data.map((slice, sliceIndex) => {
            const fraction = total === 0 ? 0 : slice.count / total;
            const dash = fraction * circumference;
            const cumulative = total === 0 ? 0 : data.slice(0, sliceIndex).reduce((sum, item) => sum + item.count, 0) / total;
            const offset = circumference * 0.25 - cumulative * circumference;
            if (slice.count === 0) return null;
            return (
              <circle
                key={slice.status}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
                className="donut-slice"
                style={{ animationDelay: `${sliceIndex * 90}ms` }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tnum text-[24px] font-semibold text-text-primary leading-none">
            {total}
          </span>
          <span className="text-[12.5px] text-text-muted mt-1"><LocalizedText>Total</LocalizedText></span>
        </div>
      </div>
      <ul className="flex-1 space-y-2">
        {data.map((slice) => (
          <li key={slice.status} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-text-secondary">
              <span
                className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <LocalizedText>{slice.status}</LocalizedText>
            </span>
            <span className="tnum font-medium text-text-primary">{slice.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
/**
 * Backlog ageing.
 *
 * Every other panel describes *how many* records there are. None of them says
 * how long the open ones have been open, which is the question an overseer
 * actually asks of a complaint register: not "are there many", but "which ones
 * have been sitting too long". Open records are bucketed by age, with the
 * oldest bucket in the strongest colour so the eye lands on the problem first.
 *
 * Buckets are cumulative in meaning but exclusive in membership: a record is in
 * exactly one bar, so the bar heights sum to the open count.
 */
export function AgeingChart({ data }: { data: Array<{ bucket: string; count: number }> }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  // Oldest last in the array; the chart reads left-to-right from fresh to stale.
  const colour = ["var(--accent-600)", "var(--steel-500)", "#B54708", "#B42318"];

  return (
    <div className="space-y-3">
      {data.map((row, i) => {
        const pct = (row.count / max) * 100;
        return (
          <div key={row.bucket} className="flex items-center gap-3">
            <span className="w-[104px] shrink-0 text-[12.5px] text-text-secondary">
              <LocalizedText>{row.bucket}</LocalizedText>
            </span>
            <div className="relative h-6 flex-1 overflow-hidden rounded-[3px] bg-tint-100">
              <div
                className="h-full rounded-[3px] transition-[width] duration-500"
                style={{
                  width: `${pct}%`,
                  backgroundColor: colour[Math.min(i, colour.length - 1)],
                  // A zero-count bucket keeps a hairline so the row still reads
                  // as "none here" rather than as a missing row.
                  minWidth: row.count === 0 ? "2px" : undefined,
                  opacity: row.count === 0 ? 0.25 : 1,
                }}
              />
            </div>
            <span className="tnum w-8 shrink-0 text-right text-[13px] font-semibold text-text-primary">
              {row.count}
            </span>
          </div>
        );
      })}
      <p className="pt-1 text-[11.5px] text-text-muted">
        <LocalizedText>Days since filing, for records still open. Closed and rejected records are
        excluded.
      </LocalizedText></p>
    </div>
  );
}
