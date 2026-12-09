/** BaraAction product mark — separate from the municipal seal. */
export function BaraActionMark({ size = 28, className = "", title, variant = "brand" }: { size?: number; className?: string; title?: string; variant?: "brand" | "inverse" }) {
 const inverse = variant === "inverse";
 return (
  <svg width={size} height={size} viewBox="0 0 140 140" className={`shrink-0 ${className}`} role={title ? "img" : "presentation"} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
   <g transform="translate(7 0)">
    <path d="M29 12H65C86 12 98 23 98 40C98 50 93 57 84 62C97 66 106 75 106 89C106 105 93 115 72 115H48L26 127V115H24C17 115 13 110 13 103V27C13 18 19 12 29 12Z" fill={inverse ? "var(--surface)" : "var(--accent-600)"} />
    <path d="M34 39H70" stroke={inverse ? "var(--accent-600)" : "var(--surface)"} strokeWidth="9" strokeLinecap="round" />
    <path d="M35 83L48 96L77 71" fill="none" stroke={inverse ? "var(--accent-600)" : "var(--gold-500)"} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
   </g>
  </svg>
 );
}
