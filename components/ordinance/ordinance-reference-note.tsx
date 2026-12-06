import { Info } from "lucide-react";

/**
 * The reference-copy note.
 *
 * The ordinance numbers, dates, and fines shipped with this system follow the
 * pattern Philippine municipalities use, but they are not certified texts. The
 * only way to state that honestly without turning the page into a disclaimer is
 * a single quiet line at the foot of the directory — and an admin screen where
 * the real values replace them.
 */
export function OrdinanceReferenceNote({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-md border border-[var(--info-200)] bg-info-50 px-3.5 py-3 ${className}`}
    >
      <span className="flex h-[1.55em] shrink-0 items-center text-info-700" aria-hidden="true">
        <Info size={14} />
      </span>
      <p className="text-[14px] leading-relaxed text-text-secondary">
        <span className="font-medium text-text-primary">Reference copies.</span>{" "}
        This directory is maintained by the DILG Municipal Office. The ordinance
        number and the exact penalty in force are those certified by the Office
        of the Sangguniang Bayan; where they differ, the certified text
        prevails. To confirm an entry, ask the barangay secretary or request a
        certified true copy from the Sangguniang Bayan.
      </p>
    </div>
  );
}
