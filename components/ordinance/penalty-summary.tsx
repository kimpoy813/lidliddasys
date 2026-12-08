import type { Ordinance } from "@/lib/types";
import {
  formatCommunityService,
  formatFine,
  formatImprisonment,
  offenseLabels,
} from "@/lib/ordinances";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * The penalty ladder as a table.
 *
 * This is the directory's primary surface. The earlier layout gave each
 * ordinance a card carrying a summary paragraph, a plain-language list, a
 * disclosure with the full schedule, an enforcement paragraph, and a legal
 * citation — five blocks per ordinance, eight ordinances, so a reader scrolling
 * for their own barangay passed roughly forty paragraphs of text to reach it.
 *
 * The rule here is that a row carries only what a resident came to find out:
 * which law, where it applies, what a first offense costs, and the highest it
 * can go. Everything else — the summary, every offense, who enforces it, the
 * legal basis — is real and stays on the page, but behind "Read everything".
 *
 * Three columns, not five. Fine and imprisonment are two consequences of the
 * same offense, so they share one cell as "₱500 · 4 hrs service" rather than
 * forcing the reader to scan across an empty dash to find the part that
 * applies. A consequence the ordinance does not impose is simply absent; the
 * dash that used to stand in its place was the thing people misread as a
 * missing value.
 */

/** "₱500 · 4 hrs service" — the consequences of one offense, compactly. */
function consequenceLine(fineCentavos: number | null, hours: number | null, days: number | null): string {
  const parts: string[] = [];
  if (fineCentavos !== null) parts.push(formatFine(fineCentavos));
  if (hours !== null) {
    parts.push(`${formatCommunityService(hours).replace(" hours", " hrs").replace(" hour", " hr")} service`);
  }
  if (days !== null) parts.push(formatImprisonment(days));
  return parts.length > 0 ? parts.join(" · ") : "No penalty set";
}

export function offenseLines(ordinance: Ordinance) {
  return ordinance.penalties
    .slice()
    .sort((a, b) => a.offense - b.offense)
    .map((p) => ({
      offense: p.offense,
      label: offenseLabels[p.offense as 1 | 2 | 3] ?? `Offense ${p.offense}`,
      line: consequenceLine(p.fineCentavos, p.communityServiceHours, p.imprisonmentDays),
      additional: p.additional,
    }));
}

/** What a first violation actually costs, for the row's headline cell. */
export function firstOffense(ordinance: Ordinance): string {
  const first = ordinance.penalties.find((p) => p.offense === 1);
  if (!first) return "No penalty set";
  return consequenceLine(first.fineCentavos, first.communityServiceHours, first.imprisonmentDays);
}

/** The ceiling: the largest fine the ordinance can impose, at any offense. */
export function highestFine(ordinance: Ordinance): string {
  const highest = Math.max(...ordinance.penalties.map((p) => p.fineCentavos ?? 0), 0);
  return highest === 0 ? "—" : formatFine(highest);
}

/**
 * Every offense, in full, for the expanded row. A definition list rather than a
 * table because it is read top-to-bottom as prose, one offense at a time.
 */
export function PenaltyLadder({ ordinance }: { ordinance: Ordinance }) {
  const rows = offenseLines(ordinance);
  if (rows.length === 0) {
    return <p className="text-[14px] leading-relaxed text-text-secondary"><LocalizedText>No penalty is recorded for this ordinance yet.</LocalizedText></p>;
  }
  return (
    <dl className="space-y-1.5">
      {rows.map((row) => (
        <div key={row.offense} className="grid grid-cols-[9.5rem_1fr] gap-3 text-[14px] leading-relaxed">
          <dt className="font-medium text-text-primary">{row.label}</dt>
          <dd className="text-text-secondary">
            {row.line}
            {row.additional && <span className="mt-0.5 block text-[13px] text-text-muted">{row.additional}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
