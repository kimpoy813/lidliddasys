/**
 * The BaraAction mark.
 *
 * The seal is the municipality's identity and stays wherever the municipal
 * government is the thing being represented — print letterheads and the about
 * page. This is the software's own mark, for BaraAction's
 * public and authenticated app chrome, the installable app icon, and the
 * browser tab.
 *
 * Drawn in the palette already in use — the action blue and accent gold — so it
 * belongs beside the seal without competing with it. The fills are the CSS
 * custom properties rather than hex values, because a component that hard-codes
 * its own blue is the thing the palette rule exists to stop. The inverse
 * treatment keeps the mark legible on the primary-blue workspace sidebar.
 * Inline SVG rather than an <img> because it is two shapes and a dot: it costs
 * nothing, needs no request, and stays sharp at any size.
 */
export function BaraActionMark({
  size = 28,
  className = "",
  title,
  variant = "brand",
}: {
  size?: number;
  className?: string;
  /** Give it a name when it stands alone and is not beside a text label. */
  title?: string;
  /** `inverse` is for dark, primary-blue surfaces. */
  variant?: "brand" | "inverse";
}) {
  const inverse = variant === "inverse";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {/* The filed complaint. */}
      <path
        d="M12 6h40a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H30l-9.5 9a2.5 2.5 0 0 1-4.2-1.8V48h-4.3A8 8 0 0 1 4 40V14a8 8 0 0 1 8-8Z"
        fill={inverse ? "var(--surface)" : "var(--accent-600)"}
      />
      <rect
        x="16"
        y="19"
        width="32"
        height="5"
        rx="2.5"
        fill={inverse ? "var(--accent-600)" : "var(--surface)"}
      />
      <rect
        x="16"
        y="30"
        width="20"
        height="5"
        rx="2.5"
        fill={inverse ? "var(--accent-600)" : "var(--surface)"}
        opacity="0.8"
      />
      {/* The gold full stop: the record closed out. */}
      <circle cx="42" cy="32.5" r="4" fill="var(--gold-500)" />
    </svg>
  );
}
