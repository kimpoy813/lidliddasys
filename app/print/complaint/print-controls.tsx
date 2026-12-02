"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintControls() {
  return (
    <div className="no-print mx-auto max-w-[794px] mb-4 flex items-center justify-between gap-3 px-2">
      <Link
        href="/admin/complaints"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to records
      </Link>
      <Button size="sm" onClick={() => window.print()}>
        <Printer size={15} aria-hidden="true" />
        Print Document
      </Button>
    </div>
  );
}