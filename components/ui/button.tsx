import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-white border border-primary hover:bg-primary-hover active:bg-primary-active disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-bg",
  secondary:
    "bg-surface text-text-primary border-2 border-border hover:bg-[#F3F4F6] hover:border-[#9AA6B5] active:bg-[#ECEFF3] disabled:bg-disabled-bg disabled:text-disabled-text",
  destructive:
    "bg-brand-red text-white border border-brand-red hover:bg-[#9C1E27] active:bg-[#861A22] disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-bg",
  "outline-danger":
    "bg-surface text-brand-red border border-brand-red/40 hover:bg-[#FDEBEC] hover:border-brand-red active:bg-[#FBD7DA]",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-[#ECEFF3] hover:text-text-primary active:bg-[#E3E7EC]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[14px] gap-1.5",
  md: "h-11 px-4 text-[15px] gap-2",
  lg: "h-12 px-5 text-[16px] gap-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", fullWidth, className = "", children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center font-semibold rounded-sm transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed select-none ${variants[variant]} ${
        sizes[size]
      } ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});