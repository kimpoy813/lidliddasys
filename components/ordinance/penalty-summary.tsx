import type { Ordinance } from "@/lib/types";
import {
  formatCommunityService,
  formatFine,
  formatImprisonment,
  offenseLabels,
} from "@/lib/ordinances";

/**
 * Plain-language penalties.
 *
 * The penalty table answers "what does each offense cost" precisely, but it
 * asks the reader to do three things at once: find their offense row, scan four
 * columns for the consequence that applies to them, and work out whether the
 * dash in a cell means "none" or "not recorded".
 *
 * Most visitors only need one sentence — *"first time, ₱500"* — and only
 * somebody deciding whether to contest a citation needs the full schedule.
 *
 * So: the common case is a short line per offense with the money in the lead,
 * and the exact schedule sits behind a disclosure for the reader who wants it.
 * This is not a simplification of the facts; every fine, day and hour is still
 * on the page. It only reorders them around the question people actually ask.
 *
 * A "short" render of a barangay curfew reads:
 *
 *   First offense    ₱300 fine  ·  8 hours community service
 *   Second offense   ₱700 fine  ·  16 hours community service
 *   Third offense    ₱1,000 fine  ·  24 hours community service
 *
 * which is the whole ordinance in three lines.
 */

/** The consequences of one offense, worded so the dash never has to be read. */
function consequences(o: Ordinance, index: number): string[] {
  const penalty = o.penalties.find((p) => p.offense === index);
  if (!penalty) return [];
  const parts: string[] = [];
  if (penalty.fineCentavos !== null) parts.push(`${formatFine(penalty.fineCentavos)} fine`);
  if (penalty.imprisonmentDays !== null) {
    parts.push(`${formatImprisonment(penalty.imprisonmentDays)} imprisonment`);
  }
  if (penalty.communityServiceHours !== null) {
    parts.push(`${formatCommunityService(penalty.communityServiceHours)} community service`);
  }
  return parts;
}

const offenseHeadings = ["First offense", "Second offense", "Third offense"];

/**
 * The headline consequence, stated as a sentence: "A first offense is a ₱500
 * fine." Used where the full ladder would be noise.
 */
export function penaltyHeadline(ordinance: Ordinance): string {
  const parts = consequences(ordinance, 1);
  if (parts.length === 0) return "No penalty is recorded for this ordinance yet.";
  return `A first offense is ${parts.join(" and ")}.`;
}

/**
 * The whole ladder as a plain list. No table, no dashes, no column scanning:
 * one line per offense, consequences separated by a middle dot.
 */
export function PenaltyLadder({ ordinance }: { ordinance: Ordinance }) {
  const rows = ordinance.penalties
    .slice()
    .sort((a, b) => a.offense - b.offense)
    .map((p) => ({
      offense: p.offense,
      heading: offenseHeadings[p.offense - 1] ?? offenseLabels[p.offense],
      parts: consequences(ordinance, p.offense),
      additional: p.additional,
    }));

  if (rows.length === 0) {
    return (
      <p className="text-[14px] leading-relaxed text-text-secondary">
        No penalty is recorded for this ordinance yet.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.offense} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <span className="shrink-0 text-[14px] font-medium text-text-primary sm:w-32">
            {row.heading}
          </span>
          <span className="min-w-0">
            <span className="text-[14px] leading-relaxed text-text-secondary">
              {row.parts.length > 0
                ? row.parts.join(" · ")
                : "No fine or imprisonment is set for this offense."}
            </span>
            {row.additional && (
              <span className="mt-0.5 block text-[13px] leading-relaxed text-text-muted">
                {row.additional}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
