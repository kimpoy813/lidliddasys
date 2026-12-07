import Image from "next/image";

interface MarkProps {
  /** Rendered box, in px. Pass the size you actually lay out at. */
  size?: number;
  className?: string;
  priority?: boolean;
  /**
   * "plate" is the full mark on the ink field — the default, and what ships as
   * the app icon. "bare" drops the plate so the mark sits straight on paper,
   * for the places where a navy tile would compete with the seal beside it.
   */
  variant?: "plate" | "bare";
  /**
   * Below ~40px the two faint rules stop resolving, so the mark swaps to its
   * reduced geometry. This is not a style option: at 16px the full drawing is
   * mush. It is chosen from `size` by default.
   */
  detail?: "auto" | "full" | "small";
}

/**
 * The BaraAction mark.
 *
 * This is the *system's* mark, not the municipality's. The seal
 * (`MunicipalSeal`) belongs to Lidlidda and identifies the institution on
 * letterheads, the About page and print forms. BaraAction is a different thing —
 * a complaint register the municipality operates — so it carries its own mark:
 * a docket row taking an impression, drawn from the same three tokens as the
 * rest of the interface (`--field` plate, paper rules, one vermilion stamp).
 *
 * Both marks appear together in the app shell, never merged: the app is
 * recognisable, and the municipality is still credited.
 *
 * The artwork is a single SVG master in `public/images/`, rasterised into the
 * icon set by `scripts/make-app-mark.mjs`, so the tab icon, the home-screen
 * icon and the in-app mark can never drift apart.
 */
export function BaraActionMark({
  size = 32,
  className = "",
  priority = false,
  variant = "plate",
  detail = "auto",
}: MarkProps) {
  const small = detail === "auto" ? size < 40 : detail === "small";
  const src =
    variant === "bare"
      ? "/images/baraaction-mark-bare.svg"
      : small
        ? "/images/baraaction-mark-small.svg"
        : "/images/baraaction-mark.svg";

  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      priority={priority}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

/**
 * The mark as a hero element: a square plate inside a plain ruled frame.
 *
 * Same rule as the seal crest — it arrives once and then rests. A printed
 * impression does not breathe, and the frame is drawn as a border, not a glow,
 * because the Ledger system has no shadows outside dialogs and toasts.
 */
export function MarkCrest({ size = 168 }: { size?: number }) {
  return (
    <figure className="relative flex items-center justify-center">
      <span
        aria-hidden="true"
        className="absolute border border-[var(--field-line)]"
        style={{ width: size + 40, height: size + 40 }}
      />
      <BaraActionMark size={size} detail="full" className="relative" />
    </figure>
  );
}
