"use client";

import { RouteError } from "@/components/ui/route-error";

export default function ResidentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError error={error} reset={reset} scope="Resident workspace" />;
}
