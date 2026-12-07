"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Explicit refresh avoids discarding edits on forms while a workspace is open. */
export function RefreshRecords() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <Button type="button" variant="secondary" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
    <RotateCw size={15} aria-hidden="true" />{pending ? "Refreshing…" : "Refresh"}
  </Button>;
}
