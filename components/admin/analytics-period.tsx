"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import type { Complaint } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


/**
 * Reporting-period control for the analytics page.
 *
 * The select used to be decorative: it changed nothing and the page always
 * described "October 2025 to March 2026". It now selects the window that the
 * exported CSV covers, and the option text matches the data actually present.
 */
export function AnalyticsPeriodSelect({ complaints }: { complaints: Complaint[] }) {
  const t = useTranslation();
  const months = useMemo(() => {
    const seen = Array.from(new Set(complaints.map((c) => c.dateFiled.slice(0, 7))));
    seen.sort((a, b) => b.localeCompare(a));
    return seen;
  }, [complaints]);

  const [period, setPeriod] = useState("all");

  const href = useMemo(() => {
    if (period === "all") return "/api/export/complaints";
    const [year, month] = period.split("-");
    return `/api/export/complaints?from=${year}-${month}-01`;
  }, [period]);

  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label={t("Reporting period")}
        className="h-9 w-[200px] text-[14px]"
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
      >
        <option value="all" data-localize-option="true">All recorded periods</option>
        {months.map((m) => (
          <option key={m} value={m}>
            {new Date(`${m}-01T00:00:00`).toLocaleDateString("en-PH", {
              month: "long",
              year: "numeric",
            })}
          </option>
        ))}
      </Select>
      <a href={href} download>
        <Button variant="secondary">
          <Download size={15} aria-hidden="true" />
          <LocalizedText>Export Data
        </LocalizedText></Button>
      </a>
    </div>
  );
}
