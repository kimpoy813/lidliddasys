/**
 * Editorial illustrations.
 *
 * Drawn in SVG rather than generated as bitmaps: they inherit the palette,
 * stay sharp at every size, cost no network request, and cannot drift from the
 * rest of the interface.
 *
 * Reviewed at their real rendered size (170–280px wide) rather than at source
 * scale. The first edition was drawn at 640px and shrunk to 200px on the page,
 * where the fine detail turned to mush and the subject stopped being readable:
 * the counter scene was two floating circles and two headless domes, which
 * could have been anything at all. Every figure here is now built from large,
 * few, contrasting shapes so the subject survives the shrink.
 *
 * Two rules for anything added here, both enforced by e2e-harness/craft.mjs:
 *   1. At 200px wide, a reader who has not read the caption should still be
 *      able to say what it is.
 *   2. A label must fit inside the shape drawn around it. A stamp that
 *      overflows its own border was this file's original defect.
 */
// Tokens. An illustration sits inside the page, so it has to be able to follow
// the palette when the palette changes; four raw hexes here were the reason
// these drawings had a blue that appeared nowhere else.
const ink = "var(--text-primary)";
const soft = "var(--tint-400)";
const line = "var(--border-tint)";
const field = "var(--tint-50)";
const accent = "var(--accent-600)";
const accentDeep = "var(--accent-700)";
const paper = "var(--surface)";

/**
 * Handing a form across a counter: two people with heads, shoulders and a
 * visible arm reaching toward each other, over a counter with a solid top.
 *
 * The previous version drew the people as a circle and a dome that stopped
 * below the counter, with no arm — so at 280px it read as two dots behind a
 * stripe, and the subject was not recoverable. Shoulders now rise above the
 * counter, the near figure has an arm that visibly holds the form, and the
 * counter has thickness.
 */
export function CounterIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="A resident handing a complaint form across a barangay hall counter to a clerk."
      className={className}
    >
      <rect x="10" y="16" width="300" height="188" rx="14" fill={field} />

      {/* The clerk, behind the counter on the right. Filled accent so the two
          people are told apart by tone as well as position. */}
      <circle cx="246" cy="74" r="17" fill={accent} />
      <path d="M 214 150 v-16 a 32 32 0 0 1 64 0 v 16 Z" fill={accent} />
      {/* Clerk's arm reaching left to take the form. */}
      <path
        d="M 232 128 q -22 12 -34 26"
        fill="none"
        stroke={accent}
        strokeWidth="13"
        strokeLinecap="round"
      />

      {/* The resident, near left, in ink. */}
      <circle cx="74" cy="80" r="17" fill={ink} />
      <path d="M 42 156 v-16 a 32 32 0 0 1 64 0 v 16 Z" fill={ink} />
      {/* Resident's arm holding the form up. */}
      <path
        d="M 88 132 q 16 6 30 0"
        fill="none"
        stroke={ink}
        strokeWidth="13"
        strokeLinecap="round"
      />

      {/* The counter: a solid top edge, then the front panel. */}
      <rect x="10" y="156" width="300" height="10" fill={line} />
      <rect x="10" y="166" width="300" height="38" rx="6" fill={paper} stroke={line} />

      {/* The form, held between them, above the counter. */}
      <g transform="rotate(-5 160 116)">
        <rect x="122" y="80" width="80" height="66" rx="5" fill={paper} stroke={accent} strokeWidth="2" />
        <rect x="134" y="92" width="46" height="7" rx="3.5" fill={ink} opacity="0.85" />
        <rect x="134" y="106" width="56" height="5" rx="2.5" fill={soft} opacity="0.7" />
        <rect x="134" y="118" width="50" height="5" rx="2.5" fill={soft} opacity="0.7" />
        <rect x="134" y="130" width="26" height="8" rx="4" fill={accent} />
      </g>

      {/* A receipt strips off the counter: filing in person leaves a record. */}
      <rect x="206" y="176" width="76" height="5" rx="2.5" fill={soft} opacity="0.45" />
      <rect x="206" y="187" width="52" height="5" rx="2.5" fill={soft} opacity="0.3" />
    </svg>
  );
}

/**
 * Personal data staying with its case: a shield whose body is the record
 * itself — a header row, ruled lines, and one highlighted line that stands for
 * the protected detail. The shield is filled solid and outlined boldly so it
 * still reads as a shield once shrunk to 190px.
 */
export function RecordsShieldIllustration({ className = "" }: { className?: string }) {
  // Rows are centred on x=130 by deriving the left edge from the width, so the
  // stack stays balanced inside the shield without hand-tuned offsets.
  const rows = [
    { y: 76, w: 92, tone: soft, opacity: 0.5 },
    { y: 102, w: 118, tone: accent, opacity: 1 },
    { y: 128, w: 84, tone: soft, opacity: 0.5 },
    { y: 154, w: 104, tone: soft, opacity: 0.35 },
  ];
  return (
    <svg
      viewBox="0 0 260 260"
      role="img"
      aria-label="A shield made of complaint record lines, standing for protected personal data."
      className={className}
    >
      {/* Shield silhouette: a straight top, straight sides, and a point. */}
      {/* One silhouette, filled paper and outlined boldly. An earlier version
          also drew an inset second shield, whose edges did not follow the outer
          one and left a pale sliver down the left side — visible at 190px. */}
      <path
        d="M130 16 L216 48 V132 C216 186 178 222 130 244 C82 222 44 186 44 132 V48 Z"
        fill={paper}
        stroke={accentDeep}
        strokeWidth="7"
        strokeLinejoin="round"
      />

      {/* The record rows *are* the content of the shield. */}
      <rect x="79" y="50" width="102" height="10" rx="5" fill={ink} opacity="0.8" />
      {rows.map((r) => (
        <rect
          key={r.y}
          x={130 - r.w / 2}
          y={r.y}
          width={r.w}
          height={9}
          rx="4.5"
          fill={r.tone}
          opacity={r.opacity}
        />
      ))}

      {/* Seal of protection at the point of the shield. */}
      <circle cx="130" cy="196" r="21" fill={accent} />
      <path
        d="M 121 196 l 6.5 6.5 L 140 188"
        fill="none"
        stroke={paper}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Empty state: an open in-tray with nothing in it, plus a ruled sheet waiting
 * beside it. The tray has a visible open mouth and a stack groove, so it reads
 * as a tray rather than as a blank panel — the previous version was two
 * rounded rectangles and could have been any container at all.
 */
export function EmptyTrayIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 150"
      role="img"
      aria-label="An open in-tray with no records in it, and one blank sheet waiting."
      className={className}
    >
      {/* The waiting sheet, standing up behind the tray. */}
      <rect x="66" y="22" width="76" height="56" rx="4" fill={paper} stroke={line} strokeWidth="2" transform="rotate(-6 104 50)" />
      <rect x="80" y="38" width="46" height="5" rx="2.5" fill={soft} opacity="0.35" transform="rotate(-6 104 50)" />
      <rect x="80" y="50" width="34" height="5" rx="2.5" fill={soft} opacity="0.25" transform="rotate(-6 104 50)" />

      {/* The tray: a back wall, a floor, and a front lip, so the mouth is open. */}
      <path d="M 34 62 h 132 v 34 h -132 Z" fill={field} stroke={line} strokeWidth="2" />
      <path d="M 26 96 h 148 l -14 34 h -120 Z" fill={paper} stroke={line} strokeWidth="2" />
      <path d="M 26 96 h 148" stroke={accentDeep} strokeWidth="4" strokeLinecap="round" />

      {/* The empty mouth reads as a shadow, not as a missing row. */}
      <rect x="44" y="104" width="112" height="8" rx="4" fill={soft} opacity="0.22" />
    </svg>
  );
}

/**
 * Tracking: a route from a filed record to a resolved one, with the travelled
 * half drawn solid and the remaining half dashed. The end is a finish flag, not
 * an unexplained arrow, so the reader can name both terminals at 200px.
 */
export function RouteIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 200"
      role="img"
      aria-label="A route from a filed complaint to a resolved one, with the completed part solid and the rest dashed."
      className={className}
    >
      <rect x="10" y="14" width="240" height="172" rx="14" fill={field} />

      {/* Remaining leg: dashed, so the whole route is visible. */}
      <path
        d="M 62 146 C 96 146 96 96 130 96 C 164 96 164 60 196 60"
        fill="none"
        stroke={soft}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="2 12"
        opacity="0.8"
      />
      {/* Completed leg: solid accent, over the first half of the same curve. */}
      <path
        d="M 62 146 C 96 146 96 96 130 96"
        fill="none"
        stroke={accent}
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Start: the filed record. */}
      <circle cx="62" cy="146" r="15" fill={paper} stroke={accent} strokeWidth="5" />
      <circle cx="62" cy="146" r="5" fill={accent} />

      {/* Checkpoint on the completed leg. */}
      <circle cx="130" cy="96" r="14" fill={paper} stroke={accentDeep} strokeWidth="4" />
      <path
        d="M 124 96 l 5 5 L 137 90"
        fill="none"
        stroke={accentDeep}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* End: a finish flag on a pole. */}
      <line x1="196" y1="24" x2="196" y2="76" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M 196 24 h 42 l -11 13 l 11 13 h -42 Z" fill={accent} />
    </svg>
  );
}
