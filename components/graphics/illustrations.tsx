/**
 * Editorial illustrations.
 *
 * Drawn in SVG rather than generated as bitmaps: they inherit the palette,
 * stay sharp at every size, cost no network request, and cannot drift from the
 * rest of the interface. Each one states something concrete about how the
 * system works rather than being generic decoration.
 */
import type { ComplaintStatus } from "@/lib/types";

const ink = "#101828";
const soft = "#8FAFD6";
const line = "#C9D8EE";
const field = "#EDF2FA";
const accent = "#2551B8";
const accentDeep = "#1C3E90";

/**
 * A complaint record as a physical docket: a card with a tracking number, a
 * few written lines, and a status stamp. Used where a page needs one strong
 * object rather than another paragraph.
 */
export function DocketIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 260"
      role="img"
      aria-label="A complaint record shown as a docket with a tracking number and a status stamp."
      className={className}
    >
      <rect x="34" y="26" width="236" height="196" rx="10" fill={field} stroke={line} />
      <rect x="50" y="42" width="236" height="196" rx="10" fill="#FFFFFF" stroke={line} />
      <rect x="50" y="42" width="236" height="44" rx="10" fill="#F7F9FD" />
      <rect x="50" y="76" width="236" height="10" fill="#F7F9FD" />
      <circle cx="72" cy="64" r="9" fill="none" stroke={accent} strokeWidth="2.5" />
      <circle cx="72" cy="64" r="3" fill={accent} />
      <text x="90" y="69" fontSize="11.5" fontWeight="700" fill={ink} fontFamily="ui-sans-serif">
        BA-2026-0013
      </text>
      <line x1="50" y1="86" x2="286" y2="86" stroke={line} />

      <rect x="68" y="104" width="150" height="9" rx="4.5" fill={ink} opacity="0.82" />
      <rect x="68" y="122" width="200" height="7" rx="3.5" fill={soft} opacity="0.55" />
      <rect x="68" y="137" width="186" height="7" rx="3.5" fill={soft} opacity="0.55" />
      <rect x="68" y="152" width="120" height="7" rx="3.5" fill={soft} opacity="0.55" />

      <g transform="rotate(-7 206 196)">
        <rect x="150" y="176" width="112" height="34" rx="6" fill="#EAF1FE" stroke={accent} strokeWidth="1.5" />
        <text x="206" y="198" textAnchor="middle" fontSize="12" fontWeight="700" fill={accentDeep} fontFamily="ui-sans-serif">
          IN PROGRESS
        </text>
      </g>

      <circle cx="286" cy="230" r="16" fill={accent} opacity="0.1" />
      <path d="M 280 230 l 4.5 4.5 L 292 225" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A resident at a counter handing over a form, reduced to the two objects that
 * matter: the form and the receiving hand-off point. Used on the walk-in and
 * help pages, where the reader is deciding between filing online and going in
 * person.
 */
export function CounterIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="A resident handing a complaint form across a barangay hall counter."
      className={className}
    >
      <rect x="18" y="24" width="284" height="172" rx="12" fill={field} />
      <rect x="18" y="150" width="284" height="46" rx="8" fill="#FFFFFF" stroke={line} />
      <rect x="18" y="150" width="284" height="8" fill={accent} opacity="0.14" />

      {/* Form being handed over */}
      <g transform="rotate(-4 150 122)">
        <rect x="96" y="84" width="112" height="74" rx="6" fill="#FFFFFF" stroke={line} />
        <rect x="110" y="98" width="52" height="6" rx="3" fill={ink} opacity="0.8" />
        <rect x="110" y="112" width="82" height="5" rx="2.5" fill={soft} opacity="0.6" />
        <rect x="110" y="124" width="76" height="5" rx="2.5" fill={soft} opacity="0.6" />
        <rect x="110" y="140" width="30" height="8" rx="4" fill={accent} opacity="0.85" />
      </g>

      {/* Two figures, kept abstract */}
      <circle cx="70" cy="96" r="13" fill={ink} opacity="0.85" />
      <path d="M 52 150 a 18 18 0 0 1 36 0 z" fill={ink} opacity="0.85" />
      <circle cx="252" cy="88" r="13" fill={accent} />
      <path d="M 234 150 a 18 18 0 0 1 36 0 z" fill={accent} />

      <circle cx="120" cy="176" r="12" fill="#FFFFFF" stroke={line} />
      <path d="M 114 176 l 4 4 l 8 -8" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      <rect x="150" y="168" width="118" height="7" rx="3.5" fill={soft} opacity="0.5" />
      <rect x="150" y="182" width="86" height="7" rx="3.5" fill={soft} opacity="0.35" />
    </svg>
  );
}

/**
 * A shield built from record rows, used on the privacy and about pages where
 * the subject is protection of personal data. The rows are the point: this is
 * protected records, not a generic security badge.
 */
export function RecordsShieldIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      role="img"
      aria-label="A shield formed from complaint record rows, representing protected personal data."
      className={className}
    >
      <path
        d="M130 18 L220 52 V132 C220 186 180 224 130 242 C80 224 40 186 40 132 V52 Z"
        fill="#FFFFFF"
        stroke={line}
        strokeWidth="2"
      />
      <path
        d="M130 30 L208 60 V132 C208 180 173 213 130 229 C87 213 52 180 52 132 V60 Z"
        fill={field}
      />
      {[72, 96, 120, 144, 168].map((y, i) => (
        <g key={y}>
          <rect x="78" y={y} width={i % 2 === 0 ? 86 : 64} height="8" rx="4" fill={i === 1 ? accent : soft} opacity={i === 1 ? 0.9 : 0.45} />
          {i < 4 && <line x1="78" y1={y + 20} x2="176" y2={y + 20} stroke={line} strokeWidth="1" />}
        </g>
      ))}
      <circle cx="130" cy="200" r="17" fill={accent} />
      <path d="M 122 200 l 5.5 5.5 L 139 193" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Empty-state graphic: an empty record tray. Used where a list has no rows,
 * so the empty state says "nothing filed yet" rather than "error".
 */
export function EmptyTrayIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 140"
      role="img"
      aria-label="An empty record tray."
      className={className}
    >
      <rect x="24" y="30" width="152" height="88" rx="10" fill={field} stroke={line} />
      <rect x="40" y="20" width="120" height="16" rx="8" fill="#FFFFFF" stroke={line} />
      <rect x="40" y="46" width="120" height="10" rx="5" fill={soft} opacity="0.35" />
      <rect x="40" y="64" width="92" height="10" rx="5" fill={soft} opacity="0.22" />
      <circle cx="100" cy="96" r="13" fill="#FFFFFF" stroke={line} strokeWidth="2" />
      <path d="M 94 96 h 12 M 100 90 v 12" stroke={accent} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Tracking illustration: a route with a start, three checks, and a destination.
 * Used on the track page's aside so the act of tracking has a picture.
 */
export function RouteIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 200"
      role="img"
      aria-label="A route from filing to resolution with three completed checkpoints."
      className={className}
    >
      <rect x="16" y="18" width="228" height="164" rx="12" fill={field} />
      <path
        d="M 52 152 C 52 96, 92 132, 110 92 C 126 56, 168 74, 196 44"
        fill="none"
        stroke={line}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M 52 152 C 52 96, 92 132, 110 92"
        fill="none"
        stroke={accent}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="52" cy="152" r="10" fill={accent} />
      <circle cx="52" cy="152" r="4" fill="#FFFFFF" />
      {[
        [88, 122],
        [110, 92],
        [148, 74],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="9" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />
          <path d={`M ${cx - 3.5} ${cy} l 3 3 l 6 -6`} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <circle cx="196" cy="44" r="13" fill="#FFFFFF" stroke={line} strokeWidth="2.5" />
      <path d="M 196 37 l -5 7 h 4 v 6 h 2 v -6 h 4 z" fill={accent} opacity="0.85" />
    </svg>
  );
}

/** Maps a status to the colour the illustrations use, for consistency. */
export function statusInk(status: ComplaintStatus): string {
  const map: Record<ComplaintStatus, string> = {
    Submitted: accent,
    "Under Review": "#5925A8",
    Assigned: "#0E5C72",
    "In Progress": "#B54708",
    Resolved: "#067647",
    Closed: "#475467",
    Rejected: "#B42318",
    Reopened: "#93370D",
  };
  return map[status];
}
