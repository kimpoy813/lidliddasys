import Image from "next/image";

interface SealProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

/**
 * Official Municipality of Lidlidda seal supplied by the project owner.
 * Preserved without modification — no recoloring, cropping, or replacement.
 */
export function MunicipalSeal({ size = 44, className = "", priority = false }: SealProps) {
  return (
    <Image
      src="/images/lidlidda-seal.webp"
      alt="Official seal of the Municipality of Lidlidda, Ilocos Sur"
      width={size}
      height={size}
      priority={priority}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}