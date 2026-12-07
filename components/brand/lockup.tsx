import { BaraActionMark } from "./mark";
import { MunicipalSeal } from "./seal";

interface LockupProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showMunicipality?: boolean;
}

const sealSizes = { sm: 34, md: 42, lg: 52 };

/**
 * Consistent institutional branding lockup:
 * Seal + BaraAction + Community Complaint Handling System
 */
export function BrandLockup({
  variant = "dark",
  size = "md",
  showSubtitle = true,
  showMunicipality = false,
}: LockupProps) {
  const isLight = variant === "light";
  return (
    <div className="flex items-center gap-3">
      <BaraActionMark size={sealSizes[size]} />
      <MunicipalSeal size={sealSizes[size] - 6} />
      <div className="leading-tight">
        <div
          className={`font-semibold tracking-tight ${
            size === "lg" ? "text-[22px]" : size === "md" ? "text-[18px]" : "text-[15px]"
          } ${isLight ? "text-[var(--paper-25)]" : "text-text-primary"}`}
        >
          BaraAction
        </div>
        {showSubtitle && (
          <div
            className={`${
              size === "lg" ? "text-[12.5px]" : "text-[11px]"
            } ${isLight ? "text-[var(--paper-200)]" : "text-text-secondary"}`}
          >
            Community Complaint Handling System
          </div>
        )}
        {showMunicipality && (
          <div
            className={`text-[11px] ${
              isLight ? "text-[var(--paper-25)]/60" : "text-text-muted"
            }`}
          >
            Municipality of Lidlidda, Ilocos Sur
          </div>
        )}
      </div>
    </div>
  );
}