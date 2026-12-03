import { Info } from "lucide-react";

/**
 * Honest demonstration label (anti-slop R-23, R-38).
 * The records in this build are thesis demonstration data, not real
 * municipal records, so the label is visible wherever records appear.
 */
export function DemoNotice({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-md border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-[12.5px] text-[#B54708] ${className}`}
      role="note"
    >
      <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">Demonstration system.</span> The records,
        names, and figures shown are sample data for a thesis prototype, not
        actual municipal records.
      </p>
    </div>
  );
}