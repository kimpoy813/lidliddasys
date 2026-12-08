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

/** The unaltered municipal seal, framed statically on the about page. */
export function SealCrest({ size = 168 }: { size?: number }) {
  return (
    <figure className="relative flex items-center justify-center">
      {/* The ring is size-plus-margin; it never clips the seal. */}
      <span
        aria-hidden="true"
        className="absolute rounded-full border border-[var(--tint-300)]"
        style={{ width: size + 46, height: size + 46 }}
      />
      <Image
        src="/images/lidlidda-seal.png"
        alt="Official seal of the Municipality of Lidlidda, Ilocos Sur"
        width={size}
        height={size}
        priority
        className="relative object-contain"
      />
    </figure>
  );
}
