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
 * printed acknowledgments, slide decks, and the paper forms the thesis
 * defence will hand around.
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