import Image from "next/image";

interface SealProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

/**
 * Official Municipality of Lidlidda seal supplied by the project owner.
 * Preserved without modification. No recoloring, cropping, or replacement.
 *
 * Served as PNG (converted losslessly from the supplied WebP, same 770x772
 * pixels) because a raster seal needs to be usable outside the browser too:
 * printed acknowledgments, outreach material, and the paper forms the
 * Municipal Hall hands out.
 */
export function MunicipalSeal({ size = 44, className = "", priority = false }: SealProps) {
  return (
    <Image
      src="/images/lidlidda-seal.png"
      alt="Official seal of the Municipality of Lidlidda, Ilocos Sur"
      width={size}
      height={size}
      priority={priority}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

/**
 * The seal as a hero element.
 *
 * It sits in the middle of a calibration ring that is drawn once on load, then
 * keeps a slow, faint pulse behind it — the same motion a printed seal would
 * have if you held it up to a lamp. Two earlier attempts at this (a spinning
 * ring, a bouncing disc) read as a casino; the rule here is that the seal
 * itself never moves and the ornament around it moves very little.
 */
export function SealCrest({ size = 168 }: { size?: number }) {
  return (
    <figure className="relative flex items-center justify-center">
      {/* The ring is size-plus-margin; it never clips the seal. */}
      <span
        aria-hidden="true"
        className="seal-calm absolute rounded-full border border-[var(--tint-300)]"
        style={{ width: size + 46, height: size + 46 }}
      />
      <span
        aria-hidden="true"
        className="seal-pulse absolute rounded-full bg-[radial-gradient(circle,var(--tint-100)_0%,transparent_68%)]"
        style={{ width: size + 96, height: size + 96 }}
      />
      <Image
        src="/images/lidlidda-seal.png"
        alt="Official seal of the Municipality of Lidlidda, Ilocos Sur"
        width={size}
        height={size}
        priority
        className="relative object-contain drop-shadow-[0_10px_24px_rgba(16,24,40,0.14)]"
      />
    </figure>
  );
}
