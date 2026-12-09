import type { ReactNode } from "react";
import { BrandArtwork } from "@/components/brand/artwork";
import { MunicipalSeal } from "@/components/brand/seal";
import { AboutHeroArtwork } from "@/components/public/about-hero-artwork";
import {
  CivicHeroArtwork,
  type CivicArtworkVariant,
} from "@/components/public/civic-hero-artwork";
import { LocalizedText } from "@/components/i18n/language-provider";

/** Shared, task-specific hero for the five public pages below the homepage. */
export function PublicPageHero({
  titleId,
  eyebrow,
  title,
  description,
  actions,
  note,
  artwork,
}: {
  titleId: string;
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  note?: ReactNode;
  artwork: CivicArtworkVariant;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="civic-ledger-hero civic-ledger-hero--secondary border-b border-border-tint bg-tint-50"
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
          {artwork === "about" && (
            <div className="public-page-hero__mobile-institution">
              <BrandArtwork
                variant="horizontal"
                alt="BaraAction — Community Complaint Management"
                priority
                className="public-page-hero__mobile-logo"
              />
              <div className="public-page-hero__mobile-seal">
                <MunicipalSeal size={56} priority className="h-14 w-14" />
                <span className="public-page-hero__seal-label">
                  <LocalizedText>Official Municipal Seal</LocalizedText>
                </span>
              </div>
            </div>
          )}
        </div>
        <div
          className="public-page-hero__scene"
          aria-hidden={artwork !== "about"}
        >
          {artwork === "about" ? (
            <AboutHeroArtwork />
          ) : (
            <CivicHeroArtwork variant={artwork} />
          )}
        </div>
      </div>
    </section>
  );
}
