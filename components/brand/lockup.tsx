import { BaraActionMark } from "./mark";
import { LocalizedText } from "@/components/i18n/language-provider";


interface LockupProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showMunicipality?: boolean;
}

const markSizes = { sm: 34, md: 42, lg: 52 };

/**
 * Consistent product-brand lockup: BaraAction's mark + name.
 * The municipal seal remains a separate symbol for official municipal
 * materials; this lockup identifies the software itself.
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
      <BaraActionMark size={markSizes[size]} variant={isLight ? "inverse" : "brand"} />
      <div className="leading-tight">
        <div
          className={`font-bold tracking-tight ${
            size === "lg" ? "text-[22px]" : size === "md" ? "text-[18px]" : "text-[15px]"
          } ${isLight ? "text-white" : "text-brand-navy"}`}
        >
          <LocalizedText>BaraAction
        </LocalizedText></div>
        {showSubtitle && (
          <div
            className={`${
              size === "lg" ? "text-[12.5px]" : "text-[11px]"
            } ${isLight ? "text-white/70" : "text-text-secondary"}`}
          >
            <LocalizedText>Community Complaint Handling System
          </LocalizedText></div>
        )}
        {showMunicipality && (
          <div
            className={`text-[11px] ${
              isLight ? "text-white/55" : "text-text-muted"
            }`}
          >
            <LocalizedText>Municipality of Lidlidda, Ilocos Sur
          </LocalizedText></div>
        )}
      </div>
    </div>
  );
}
