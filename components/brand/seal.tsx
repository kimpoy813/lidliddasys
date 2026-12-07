import Image from "next/image";

interface SealProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

/**
 * Official Municipality of Lidlidda seal supplied by the project owner.
 *
 * The artwork is unaltered: no recolouring, no cropping, no replacement, and
 * the white *inside* the ring (behind the lettering) is part of the design and
 * is preserved exactly.
 *
 * One thing was removed: the white rectangle around the circular seal. The
 * source was an RGB bitmap whose margin was blank white pixels, so on a tinted
 * surface the seal sat in a visible white box. `scripts/make-seal-transparent.py`
 * clears only the white connected to the outside of the ring and keeps every
 * enclosed white pixel, at the same 770x772 size. The result is an RGBA PNG, so
 * places that print on white stock (the letterheads) set `bg-white` explicitly.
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
 * It sits in the middle of a calibration ring that is drawn once on arrival and
 * then stops. There is deliberately no loop behind it: a printed seal does not
 * breathe, and a slow ambient glow is the tell that a screen was decorated
 * rather than designed. Two earlier attempts (a spinning ring, a bouncing
 * disc) read as a casino. The rule here is that the seal never moves and the
 * ornament around it moves once, then rests.
 */
export function SealCrest({ size = 168 }: { size?: number }) {
  return (
    <figure className="relative flex items-center justify-center">
      {/* The ring is size-plus-margin; it never clips the seal. */}
      <span
        aria-hidden="true"
        className="seal-calm absolute rounded-[2px] border border-[var(--tint-300)]"
        style={{ width: size + 46, height: size + 46 }}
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
