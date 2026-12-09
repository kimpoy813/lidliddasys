import { BrandArtwork } from "./artwork";
import { LocalizedText } from "@/components/i18n/language-provider";

interface LockupProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showMunicipality?: boolean;
}

const logoWidths = { sm: "w-[168px]", md: "w-[210px]", lg: "w-[252px]" };
const municipalityOffsets = { sm: "pl-[27.5%]", md: "pl-[27.5%]", lg: "pl-[27.5%]" };

/**
 * The original horizontal artwork is the software logo. The municipal seal is
 * a separate mark and is never substituted for BaraAction branding.
 */
export function BrandLockup({
  variant = "dark",
  size = "md",
  showMunicipality = false,
}: LockupProps) {
  return (
    <span className="inline-flex min-w-0 flex-col items-start">
      <BrandArtwork
        variant={variant === "light" ? "inverse" : "horizontal"}
        alt="BaraAction — Community Complaint Management"
        className={`${logoWidths[size]} max-w-full`}
      />
      {showMunicipality && (
        <span
          className={`${municipalityOffsets[size]} mt-0.5 block w-full truncate text-[10.5px] font-medium leading-tight ${
            variant === "light" ? "text-white/75" : "text-text-muted"
          }`}
        >
          <LocalizedText>Lidlidda, Ilocos Sur</LocalizedText>
        </span>
      )}
    </span>
  );
}
