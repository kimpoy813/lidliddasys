"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";

export function KpFormPrintControls() {
  return (
    <div className="mx-auto mb-4 flex max-w-[794px] justify-end print:hidden">
      <Button size="sm" variant="secondary" onClick={() => window.print()}>
        <Printer size={15} aria-hidden="true" />
        <LocalizedText>Print form</LocalizedText>
      </Button>
    </div>
  );
}
