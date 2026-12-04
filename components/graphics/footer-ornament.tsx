/**
 * Footer ornament.
 *
 * Two faint docket cards, the same objects used in the hero illustration, set
 * at low opacity on the footer's blue field. It reads as texture at a glance
 * but resolves into the product's subject — filed records — on a second look.
 *
 * Purely decorative, so it is hidden from assistive tech and never carries
 * information. Strokes are currentColor so the caller controls the tint.
 */
export function FooterOrnament({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 220"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1.25">
        {/* Back card, rotated */}
        <g transform="rotate(-7 150 110)" opacity="0.55">
          <rect x="46" y="34" width="150" height="126" rx="8" />
          <line x1="46" y1="64" x2="196" y2="64" />
          <circle cx="63" cy="49" r="5" />
          <line x1="82" y1="49" x2="132" y2="49" strokeWidth="2" />
          <line x1="62" y1="84" x2="178" y2="84" />
          <line x1="62" y1="98" x2="160" y2="98" />
          <line x1="62" y1="112" x2="170" y2="112" />
        </g>

        {/* Front card */}
        <g transform="rotate(3 250 120)">
          <rect x="176" y="42" width="164" height="138" rx="9" />
          <line x1="176" y1="74" x2="340" y2="74" />
          <circle cx="194" cy="58" r="5.5" />
          <line x1="212" y1="58" x2="270" y2="58" strokeWidth="2" />
          <line x1="192" y1="94" x2="322" y2="94" />
          <line x1="192" y1="109" x2="300" y2="109" />
          <line x1="192" y1="124" x2="312" y2="124" />
          {/* Status stamp */}
          <rect x="266" y="146" width="58" height="19" rx="9.5" />
          <line x1="277" y1="156" x2="313" y2="156" strokeWidth="2" />
        </g>

        {/* Route line, continuing the motif out of frame */}
        <path
          d="M 22 186 C 96 186, 120 156, 190 168 C 250 178, 286 196, 360 178"
          strokeWidth="1.25"
          strokeDasharray="4 5"
          opacity="0.75"
        />
        <circle cx="22" cy="186" r="3.5" />
        <circle cx="360" cy="178" r="3.5" />
      </g>
    </svg>
  );
}
