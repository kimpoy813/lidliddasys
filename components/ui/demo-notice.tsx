/**
 * Honest demonstration label.
 * The records in this build are thesis demonstration data, not real
 * municipal records, so the label appears wherever records appear.
 * It is styled as a document annotation: a rule, a small caps label, text.
 */
export function DemoNotice({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-2 border-brand-gold bg-accent-weak px-3.5 py-2.5 ${className}`}
      role="note"
    >
      <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-warning">
        Demonstration data
      </span>
      <p className="text-[12.5px] leading-relaxed text-[#5A4A28]">
        Names, records, and figures are sample data for a thesis prototype, not
        actual municipal records.
      </p>
    </div>
  );
}
