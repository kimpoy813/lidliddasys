"use client";

import Link from "next/link";
import { Printer, Download } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";
import { csvRow } from "@/lib/csv";
import type { LogbookEntry } from "@/lib/logbook";

export function QuarterlyExportButtons({
  entries,
  printHref,
  isMunicipal,
}: {
  entries: LogbookEntry[];
  printHref: string;
  isMunicipal: boolean;
}) {
  function exportCsv() {
    const rows = [
      csvRow([
        "Reference No.",
        "Date Received",
        "Complainant",
        "Respondent",
        "Nature of Complaint",
        "Category",
        "Final Status",
        "Date Resolved/Disposed",
        ...(isMunicipal ? ["Barangay"] : []),
      ]),
      ...entries.map((e) =>
        csvRow([
          e.referenceNumber,
          e.dateReceived,
          e.complainantName,
          e.respondentName,
          e.natureOfComplaint,
          e.category,
          e.finalStatus,
          e.dateResolved ?? "",
          ...(isMunicipal ? [e.barangayName ?? ""] : []),
        ])
      ),
    ];
    const body = `\uFEFF${rows.join("\r\n")}\r\n`;
    const blob = new Blob([body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quarterly-complaint-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={exportCsv}>
        <Download size={15} aria-hidden="true" /> <LocalizedText>Export Excel (CSV)</LocalizedText>
      </Button>
      <ButtonLink href={printHref} variant="secondary" size="sm">
        <Printer size={15} aria-hidden="true" /> <LocalizedText>Print / PDF</LocalizedText>
      </ButtonLink>
    </div>
  );
}
