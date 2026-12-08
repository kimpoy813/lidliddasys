"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Printer, Calendar, FileBarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


type ReportOption = {
  title: string;
  description: string;
  /** What the report covers, in words. The dates come from the pickers. */
  covers: string;
  type: string;
  /** Which `/print/report?report=` value this card generates. */
  slug: string;
};

/**
 * Report picker + library.
 *
 * The two "Generate" controls used to be plain links to `/print/report`, so the
 * chosen type/period/barangay was thrown away. They now build a real query
 * string and the print page actually honours it.
 */
export function ReportsPicker({
  reports,
  barangays,
  lockedBarangayId,
}: {
  reports: ReportOption[];
  barangays: { id: string; name: string }[];
  /**
   * Set for a barangay administrator: their report is their own barangay, so
   * the control shows that one barangay and cannot be changed, rather than
   * offering eleven that the print page will ignore.
   */
  lockedBarangayId?: string;
}) {
  const [type, setType] = useState(reports[0].slug);
  const [barangayId, setBarangayId] = useState(lockedBarangayId ?? "all");
  const [period, setPeriod] = useState("90");
  const t = useTranslation();

  /**
   * One label per select value, read from the same table the control renders,
   * so a card can never describe a window other than the one it links to.
   */
  const PERIODS = [
    { value: "30", label: "Last 30 days" },
    { value: "90", label: "Last 90 days" },
    { value: "180", label: "Last 6 months" },
    { value: "365", label: "Last 12 months" },
    { value: "all", label: "All records to date" },
  ] as const;
  const periodLabel =
    PERIODS.find((p) => p.value === period)?.label ?? "Selected period";

  const href = useMemo(() => {
    const params = new URLSearchParams({ report: type });
    if (barangayId !== "all") params.set("barangayId", barangayId);
    // Resolve the period to real ISO dates here, so the printed sheet can state
    // the exact window it covers instead of a hard-coded label.
    if (period !== "all") {
      const days = Number(period);
      const to = new Date();
      const from = new Date();
      from.setDate(from.getDate() - days);
      params.set("from", from.toISOString().slice(0, 10));
      params.set("to", to.toISOString().slice(0, 10));
    }
    return `/print/report?${params.toString()}`;
  }, [type, barangayId, period]);

  /**
   * A card's own Generate link carries the selected period too. It used to drop
   * both the type and the period, so the card you clicked printed a document
   * with none of what you had chosen.
   */
  const hrefFor = (slug: string) => {
    const params = new URLSearchParams({ report: slug });
    if (barangayId !== "all") params.set("barangayId", barangayId);
    if (period !== "all") {
      const days = Number(period);
      const to = new Date();
      const from = new Date();
      from.setDate(from.getDate() - days);
      params.set("from", from.toISOString().slice(0, 10));
      params.set("to", to.toISOString().slice(0, 10));
    }
    return `/print/report?${params.toString()}`;
  };

  return (
    <>
      <div className="rounded-lg border border-border-tint bg-tint-50 p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
          <div className="flex-1">
            <label
              htmlFor="report-type"
              className="mb-1.5 block text-[14px] font-semibold text-text-primary"
            >
              <LocalizedText>Report type
            </LocalizedText></label>
            <Select
              id="report-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {reports.map((r) => (
                <option key={r.slug} value={r.slug} data-localize-option="true">
                  {r.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1">
            <label
              htmlFor="report-period"
              className="mb-1.5 block text-[14px] font-semibold text-text-primary"
            >
              <LocalizedText>Reporting period
            </LocalizedText></label>
            <Select
              id="report-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value} data-localize-option="true">
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1">
            <label
              htmlFor="report-barangay"
              className="mb-1.5 block text-[14px] font-semibold text-text-primary"
            >
              <LocalizedText>Barangay
            </LocalizedText></label>
            <Select
              id="report-barangay"
              value={barangayId}
              disabled={Boolean(lockedBarangayId)}
              onChange={(e) => setBarangayId(e.target.value)}
            >
              {!lockedBarangayId && <option value="all" data-localize-option="true">All barangays</option>}
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {t("Barangay")} {b.name}
                </option>
              ))}
            </Select>
          </div>
          <Link href={href}>
            <Button size="md">
              <Printer size={16} aria-hidden="true" />
              <LocalizedText>Generate report
            </LocalizedText></Button>
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            <LocalizedText>Available reports
          </LocalizedText></h2>
        </div>
        <ul className="divide-y divide-[#F2F4F7]">
          {reports.map((report) => (
            <li
              key={report.slug}
              className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-4 py-3"
            >
              <FileBarChart
                size={20}
                className="text-brand-blue shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-semibold text-text-primary">
                    <LocalizedText>{report.title}</LocalizedText>
                  </h3>
                  <span className="rounded-md bg-[#F2F4F7] px-1.5 py-0.5 text-[12.5px] font-medium text-text-secondary">
                    <LocalizedText>{report.type}</LocalizedText>
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-text-secondary">
                  <LocalizedText>{report.description}</LocalizedText>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-[13px] text-text-muted">
                  <Calendar size={13} aria-hidden="true" />
                  <LocalizedText>{report.covers}</LocalizedText> <LocalizedText>· </LocalizedText><LocalizedText>{periodLabel}</LocalizedText>
                </span>
                <Link href={hrefFor(report.slug)}>
                  <Button variant="secondary" size="sm">
                    <Printer size={14} aria-hidden="true" />
                    <LocalizedText>Generate
                  </LocalizedText></Button>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
