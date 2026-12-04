"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, Home, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";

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
        <p className="section-mark">Something went wrong</p>
        <h1 className="mt-3 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-text-primary">
          This page could not load
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-text-secondary">
          The connection to the records service dropped while the page was
          loading. Nothing you have filed was lost — submitted complaints and
          accounts are stored on the server, not in this browser.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => reset()}>
            <RotateCw size={15} aria-hidden="true" />
            Try again
          </Button>
          <Link href="/">
            <Button variant="secondary">
              <Home size={15} aria-hidden="true" />
              Homepage
            </Button>
          </Link>
          <Link href="/help">
            <Button variant="ghost">
              <LifeBuoy size={15} aria-hidden="true" />
              Get help
            </Button>
          </Link>
        </div>

        {error.digest && (
          <p className="mt-6 border-t border-border-tint pt-3 text-[11.5px] text-text-faint">
            Reference for support:{" "}
            <span className="tnum select-all text-text-muted">{error.digest}</span>
          </p>
        )}
      </div>
    </div>
  );
}
