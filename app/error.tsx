"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";
import { Button } from "@/components/ui/button";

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
        <MunicipalSeal size={52} className="mx-auto" />
        <h1 className="mt-5 text-[22px] font-semibold text-text-primary">
          Something went wrong
        </h1>
        <p className="mt-2 text-[13.5px] text-text-secondary leading-relaxed">
          The page could not be loaded. This may be a temporary connection
          problem. Try again, or return to the homepage.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Button variant="secondary" onClick={() => reset()}>
            Try again
          </Button>
          <Link href="/">
            <Button>Go to Homepage</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}