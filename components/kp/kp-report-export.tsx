"use client";

import { Download, Printer } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";

export function KpReportExportLinks({ csvHref, printHref, valid }: { csvHref: string; printHref: string; valid: boolean }) {
  function confirmExport(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!valid && !window.confirm("This KP report has a validation mismatch. Export or print only after staff review. Continue?")) event.preventDefault();
  }
  return <div className="flex flex-wrap gap-2 print:hidden">
    <ButtonLink href={csvHref} variant="secondary" size="sm" onClick={confirmExport}><Download size={15} aria-hidden="true" /><LocalizedText>Download CSV</LocalizedText></ButtonLink>
    <ButtonLink href={printHref} size="sm" onClick={confirmExport}><Printer size={15} aria-hidden="true" /><LocalizedText>Print report</LocalizedText></ButtonLink>
  </div>;
}

export function KpReportPrintButton({ valid }: { valid: boolean }) {
  return <div className="mx-auto mb-4 flex max-w-[1200px] justify-end print:hidden"><button type="button" className="touch-target-compact rounded-md bg-brand-blue px-4 py-2 text-[13px] font-medium text-white" onClick={() => { if (valid || window.confirm("This KP report has a validation mismatch. Print only after staff review. Continue?")) window.print(); }}><LocalizedText>Print report</LocalizedText></button></div>;
}
