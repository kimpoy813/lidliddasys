"use client";

import { ArrowLeft, Printer } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

export function QuarterlyPrintControls() {
  return (
    <div className="no-print mx-auto max-w-[794px] mb-4 flex items-center justify-between gap-3 px-2">
      <a
        href="/admin/quarterly-reports"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to reports</LocalizedText>
      </a>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-[13px] font-medium text-text-primary hover:bg-[var(--gray-50)]"
      >
        <Printer size={15} aria-hidden="true" />
        <LocalizedText>Print Report</LocalizedText>
      </button>
    </div>
  );
}
