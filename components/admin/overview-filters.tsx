"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Select } from "@/components/ui/field";

/**
 * Overview filters.
 *
 * These were previously two <Select> elements with hard-coded options that did
 * nothing at all — clicking them changed a box and no number moved. They now
 * drive the page through the URL, so a filtered view is shareable and the back
 * button behaves.
 *
 * The router transition is surfaced as a small spinner so a slow database does
 * not look like a dead control.
 */
const RANGES = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
  { value: "all", label: "All time" },
];

export function OverviewFilters({
  barangays,
  range,
  barangay,
}: {
  barangays: Array<{ id: string; name: string }>;
  range: string;
  barangay: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function apply(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === "" || value === "all") next.delete(key);
    else next.set(key, value);
    const query = next.toString();
    startTransition(() => {
      router.push(query ? `/admin/municipal?${query}` : "/admin/municipal");
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`text-text-faint transition-opacity ${pending ? "opacity-100" : "opacity-0"}`}
        aria-hidden="true"
      >
        <Loader2 size={14} className="animate-spin" />
      </span>
      <Select
        aria-label="Date range"
        className="w-[190px] max-w-full"
        value={range}
        onChange={(e) => apply("range", e.target.value)}
      >
        {RANGES.map((r) => (
          <option key={r.value} value={r.value} data-localize-option="true">
            {r.label}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Barangay filter"
        className="h-9 w-[210px] max-w-full text-[14px]"
        value={barangay}
        onChange={(e) => apply("barangay", e.target.value)}
      >
        <option value="all" data-localize-option="true">All barangays</option>
        {barangays.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
