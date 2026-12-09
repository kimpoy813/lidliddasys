import type { ReactNode } from "react";
import { BrandArtwork } from "@/components/brand/artwork";
import { SealCrest } from "@/components/brand/seal";
import { LocalizedText } from "@/components/i18n/language-provider";

/** Shared public-page hero: homepage typography with the municipal brand pair. */
export function PublicPageHero({
  titleId,
  eyebrow,
  title,
  description,
  actions,
  note,
}: {
  titleId: string;
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  note?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="civic-ledger-hero border-b border-border-tint bg-tint-50"
    >
      <div className="civic-ledger-hero__inner">
        <div className="civic-ledger-hero__copy">
          <span className="gold-rule" aria-hidden="true" />
          <p className="civic-ledger-hero__context">
            <LocalizedText>{eyebrow}</LocalizedText>
          </p>
          <h1 id={titleId} className="civic-ledger-hero__title">
            <LocalizedText>{title}</LocalizedText>
          </h1>
          <p className="civic-ledger-hero__description">
            <LocalizedText>{description}</LocalizedText>
          </p>
          {actions && <div className="civic-ledger-hero__actions">{actions}</div>}
          {note && <div className="civic-ledger-hero__note">{note}</div>}
        </div>
        <div className="public-page-hero__art">
          <div className="public-page-hero__composition">
            <div className="public-page-hero__brand">
              <BrandArtwork
                variant="horizontal"
                alt="BaraAction — Community Complaint Management"
                priority
                className="public-page-hero__logo"
              />
            </div>
            <div className="public-page-hero__seal">
              <SealCrest size={88} />
              <span className="public-page-hero__seal-label">
                <LocalizedText>Official Municipal Seal</LocalizedText>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
