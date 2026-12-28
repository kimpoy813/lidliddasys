import { useId, type ReactNode } from "react";
import {
  BrandIllustration,
  type BrandIllustrationName,
} from "@/components/brand/artwork";

/** A real no-records state: calm explanation, no invented record, one next step. */
export function EmptyState({
  illustration,
  title,
  children,
  action,
  className = "",
}: {
  illustration: BrandIllustrationName;
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  return (
    <section
      className={`surface-panel px-5 py-8 sm:px-8 sm:py-9 ${className}`}
      role="status"
      aria-labelledby={titleId}
    >
      <div className="mx-auto grid max-w-[760px] items-center gap-5 sm:grid-cols-[minmax(132px,190px)_1fr] sm:gap-8">
        <BrandIllustration
          name={illustration}
          className="mx-auto w-[128px] sm:w-full"
        />
        <div className="min-w-0 text-center sm:text-left">
          <h2 id={titleId} className="font-heading text-[17px] font-bold leading-snug tracking-[-0.015em] text-text-primary">
            {title}
          </h2>
          <div className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            {children}
          </div>
          {action && <div className="mt-3 flex justify-center sm:justify-start">{action}</div>}
        </div>
      </div>
    </section>
  );
}
