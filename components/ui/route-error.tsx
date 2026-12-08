"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, Home, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * Shared failure panel for route-level error boundaries.
 *
 * The important content here is reassurance, not the error text: someone
 * mid-complaint needs to know their record is safe and that retrying is the
 * right next move. The digest is shown small because it is the only thing
 * support can use to find the failure later.
 */
export function RouteError({
  error,
  reset,
  scope,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  scope: string;
}) {
  useEffect(() => {
    console.error(`${scope} error:`, error);
  }, [error, scope]);

  return (
    <div className="mx-auto max-w-[560px] px-5 py-16 sm:px-8">
      <div className="rise rounded-lg border border-border bg-surface p-6 shadow-xs sm:p-8">
        <p className="section-mark"><LocalizedText>Something went wrong</LocalizedText></p>
        <h1 className="mt-3 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-text-primary">
          <LocalizedText>This page could not load
        </LocalizedText></h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>This page could not load its records. Please try again; if the problem
          continues, contact the municipal office. A submission is only confirmed
          when you receive a successful confirmation.
        </LocalizedText></p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => reset()}>
            <RotateCw size={15} aria-hidden="true" />
            <LocalizedText>Try again
          </LocalizedText></Button>
          <Link href="/">
            <Button variant="secondary">
              <Home size={15} aria-hidden="true" />
              <LocalizedText>Homepage
            </LocalizedText></Button>
          </Link>
          <a href="tel:+63776330100" className="inline-flex min-h-11 items-center gap-2 rounded-md px-4 py-2 text-[14px] font-semibold text-text-secondary hover:bg-[var(--gray-100)]">
            <Phone size={15} aria-hidden="true" />
            <LocalizedText>Contact the Municipal Office</LocalizedText>
          </a>
        </div>

        {error.digest && (
          <p className="mt-6 border-t border-border-tint pt-3 text-[11.5px] text-text-faint">
            <LocalizedText>Reference for support:</LocalizedText>{" "}
            <span className="tnum select-all text-text-muted">{error.digest}</span>
          </p>
        )}
      </div>
    </div>
  );
}
