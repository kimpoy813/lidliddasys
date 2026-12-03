"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Printer, Calendar, FileBarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";

type ReportOption = {
  title: string;
  description: string;
  period: string;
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
}: {
  reports: ReportOption[];
  barangays: { id: string; name: string }[];
}) {
  const [type, setType] = useState(reports[0].slug);
  const [barangayId, setBarangayId] = useState("all");

  const href = useMemo(() => {
    const params = new URLSearchParams({ report: type });
    if (barangayId !== "all") params.set("barangayId", barangayId);
    return `/print/report?${params.toString()}`;
  }, [type, barangayId]);

  return (
    <>
      <div className="rounded-lg border border-border bg-surface shadow-xs p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
          <div className="flex-1">
            <label
              htmlFor="report-type"
              className="mb-1.5 block text-[14px] font-semibold text-text-primary"
            >
              Report type
            </label>
            <Select
              id="report-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {reports.map((r) => (
                <option key={r.slug} value={r.slug}>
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
              Reporting period
            </label>
            <Select id="report-period">
              <option>March 2026</option>
              <option>February 2026</option>
              <option>January to March 2026</option>
              <option>October 2025 to March 2026</option>
            </Select>
          </div>
          <div className="flex-1">
            <label
              htmlFor="report-barangay"
              className="mb-1.5 block text-[14px] font-semibold text-text-primary"
            >
              Barangay
            </label>
            <Select
              id="report-barangay"
              value={barangayId}
              onChange={(e) => setBarangayId(e.target.value)}
            >
              <option value="all">All barangays</option>
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <Link href={href}>
            <Button size="lg">
              <Printer size={16} aria-hidden="true" />
              Generate report
            </Button>
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Available reports
          </h2>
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
                    {report.title}
                  </h3>
                  <span className="rounded-md bg-[#F2F4F7] px-1.5 py-0.5 text-[12.5px] font-medium text-text-secondary">
                    {report.type}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-text-secondary">
                  {report.description}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="tnum inline-flex items-center gap-1.5 text-[13px] text-text-muted">
                  <Calendar size={13} aria-hidden="true" />
                  {report.period}
                </span>
                <Link
                  href={
                    barangayId === "all"
                      ? `/print/report?report=${report.slug}`
                      : `/print/report?report=${report.slug}&barangayId=${barangayId}`
                  }
                >
                  <Button variant="secondary" size="sm">
                    <Printer size={14} aria-hidden="true" />
                    Generate
                  </Button>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
