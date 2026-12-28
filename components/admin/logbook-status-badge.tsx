import type { LogbookDisposition } from "@/lib/logbook";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * A tinted chip for the logbook's derived workflow status (spec part 6).
 *
 * Colours group by meaning, not by decoration: restrained blue for cases that
 * are open or actively handled, the informational blue for a completed
 * procedural milestone, amber for states that require attention, green for
 * settled or resolved, red for not settled, and neutral grey for closed or
 * other dispositions. Every colour is a shared token; nothing here writes a
 * raw hex or reaches for a token the design system does not define.
 */
const styles: Record<LogbookDisposition, { text: string; bg: string; border: string; dot: string }> = {
  "PENDING REVIEW": { text: "var(--accent-700)", bg: "var(--accent-50)", border: "var(--accent-100)", dot: "var(--accent-400)" },
  "UNDER INITIAL ASSESSMENT": { text: "var(--accent-700)", bg: "var(--accent-100)", border: "var(--accent-200)", dot: "var(--accent-600)" },
  "HEARING COMPLETED": { text: "var(--info-700)", bg: "var(--info-50)", border: "var(--info-200)", dot: "var(--info-600)" },
  "FOR FURTHER PROCEEDINGS": { text: "var(--warning-700)", bg: "var(--warning-50)", border: "var(--warning-200)", dot: "var(--warning-600)" },
  "REFERRED TO KATARUNGANG PAMBARANGAY": { text: "var(--accent-700)", bg: "var(--accent-50)", border: "var(--accent-100)", dot: "var(--accent-400)" },
  "UNDER MEDIATION": { text: "var(--accent-700)", bg: "var(--accent-100)", border: "var(--accent-200)", dot: "var(--accent-600)" },
  "UNDER CONCILIATION": { text: "var(--accent-700)", bg: "var(--accent-100)", border: "var(--accent-200)", dot: "var(--accent-600)" },
  SETTLED: { text: "var(--success-700)", bg: "var(--success-50)", border: "var(--success-200)", dot: "var(--success-600)" },
  "NOT SETTLED": { text: "var(--danger-700)", bg: "var(--danger-50)", border: "var(--danger-200)", dot: "var(--danger-600)" },
  "CERTIFICATION TO FILE ACTION": { text: "var(--warning-700)", bg: "var(--warning-50)", border: "var(--warning-200)", dot: "var(--warning-600)" },
  "OTHER AUTHORIZED DISPOSITION": { text: "var(--gray-700)", bg: "var(--gray-100)", border: "var(--gray-200)", dot: "var(--gray-400)" },
  RESOLVED: { text: "var(--success-700)", bg: "var(--success-50)", border: "var(--success-200)", dot: "var(--success-600)" },
  CLOSED: { text: "var(--gray-600)", bg: "var(--gray-100)", border: "var(--gray-200)", dot: "var(--gray-400)" },
};

export function LogbookStatusBadge({ status }: { status: LogbookDisposition }) {
  const style = styles[status] ?? styles["PENDING REVIEW"];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-sm border px-2 py-[3px] text-[12.5px] font-medium leading-4 whitespace-nowrap"
      style={{ color: style.text, backgroundColor: style.bg, borderColor: style.border }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: style.dot }} aria-hidden="true" />
      <LocalizedText>{status}</LocalizedText>
    </span>
  );
}
