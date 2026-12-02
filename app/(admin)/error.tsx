"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Workspace error:", error);
  }, [error]);

  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-12 text-center">
      <h1 className="text-[19px] font-semibold text-text-primary">
        Records could not be loaded
      </h1>
      <p className="mt-2 text-[13px] text-text-secondary">
        The workspace data did not load. Check your connection and try again.
      </p>
      <Button className="mt-5" onClick={() => reset()}>
        Reload records
      </Button>
    </div>
  );
}