"use client";

import { useEffect } from "react";
import Link from "next/link";
import { BaraActionMark } from "@/components/brand/mark";
import { Button } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";


export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5">
      <div className="max-w-md text-center">
        <BaraActionMark size={48} className="mx-auto" />
        <h1 className="mt-5 text-[22px] font-semibold text-text-primary">
          <LocalizedText>Something went wrong
        </LocalizedText></h1>
        <p className="mt-2 text-[14px] text-text-secondary leading-relaxed">
          <LocalizedText>The page could not be loaded. This may be a temporary connection
          problem. Try again, or return to the homepage.
        </LocalizedText></p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Button variant="secondary" onClick={() => reset()}>
            <LocalizedText>Try again
          </LocalizedText></Button>
          <Link href="/">
            <Button><LocalizedText>Go to Homepage</LocalizedText></Button>
          </Link>
        </div>
      </div>
    </div>
  );
}