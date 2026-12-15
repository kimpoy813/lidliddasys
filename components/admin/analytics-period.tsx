"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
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
    const [year, month] = period.split("-").map(Number);
    // Both ends of the chosen month. A `from` alone exported that month and
    // every month after it, so "February" quietly included March onward.
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const from = `${year}-${String(month).padStart(2, "0")}-01`;
    const to = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return `/api/export/complaints?from=${from}&to=${to}`;
  }, [period]);

  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label={t("Reporting period")}
        className="w-[200px]"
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
      <ButtonLink href={href} download variant="secondary" size="regular">
        <Download size={15} aria-hidden="true" />
        <LocalizedText>Export Data</LocalizedText>
      </ButtonLink>
    </div>
  );
}
