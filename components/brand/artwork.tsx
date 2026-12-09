import Image from "next/image";

export type BrandArtworkVariant = "horizontal" | "inverse" | "mark";

/** Static, original BaraAction artwork for places that use a pre-composed logo. */
export function BrandArtwork({
  variant = "horizontal",
  className = "",
  priority = false,
  alt = "BaraAction",
}: {
  variant?: BrandArtworkVariant;
  className?: string;
  priority?: boolean;
  alt?: string;
}) {
  const image =
    variant === "inverse"
      ? { src: "/images/baraaction-horizontal-inverse.png", width: 1335, height: 336 }
      : variant === "mark"
        ? { src: "/images/baraaction-mark.png", width: 560, height: 560 }
        : { src: "/images/baraaction-horizontal.png", width: 1335, height: 336 };

  return (
    <Image
      src={image.src}
      alt={alt}
      width={image.width}
      height={image.height}
      priority={priority}
      sizes={variant === "mark" ? "56px" : "(max-width: 640px) 180px, 220px"}
      className={`block h-auto object-contain ${className}`}
    />
  );
}

export type BrandGraphicIconName =
  | "case-records"
  | "file-complaint"
  | "hearings"
  | "notifications"
  | "ordinances"
  | "reports"
  | "track-complaint"
  | "verification";

const graphicIcons: Record<BrandGraphicIconName, string> = {
  "case-records": "/images/brand/icons/icon-case-records.png",
  "file-complaint": "/images/brand/icons/icon-file-complaint.png",
  hearings: "/images/brand/icons/icon-hearings.png",
  notifications: "/images/brand/icons/icon-notifications.png",
  ordinances: "/images/brand/icons/icon-ordinances.png",
  reports: "/images/brand/icons/icon-reports.png",
  "track-complaint": "/images/brand/icons/icon-track-complaint.png",
  verification: "/images/brand/icons/icon-verification.png",
};

/** Original service artwork; UI controls continue to use the Lucide icon set. */
export function BrandGraphicIcon({
  name,
  size = 24,
  className = "",
}: {
  name: BrandGraphicIconName;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={graphicIcons[name]}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`block shrink-0 object-contain ${className}`}
    />
  );
}

export type BrandIllustrationName =
  | "case-records"
  | "notifications"
  | "reports"
  | "track-complaint";

const illustrations: Record<BrandIllustrationName, string> = {
  "case-records": "/images/brand/empty/empty-case-records.png",
  notifications: "/images/brand/empty/empty-notifications.png",
  reports: "/images/brand/empty/empty-reports.png",
  "track-complaint": "/images/brand/empty/empty-track-complaint.png",
};

/** Calm, non-interactive illustrations for true empty states only. */
export function BrandIllustration({
  name,
  className = "",
}: {
  name: BrandIllustrationName;
  className?: string;
}) {
  return (
    <Image
      src={illustrations[name]}
      alt=""
      aria-hidden="true"
      width={480}
      height={320}
      className={`block h-auto object-contain ${className}`}
    />
  );
}
