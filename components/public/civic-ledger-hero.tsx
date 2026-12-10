import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";

/** A task-first welcome: the filing and tracking routes are the two actions. */
export function CivicLedgerHero() {
  return (
    <section
      aria-labelledby="home-heading"
      className="civic-ledger-hero border-b border-border-tint bg-tint-50"
    >
      <div className="civic-ledger-hero__inner">
        <div className="civic-ledger-hero__copy">
          <span className="gold-rule" aria-hidden="true" />
          <p className="civic-ledger-hero__context">
            <LocalizedText>Municipality of Lidlidda, Ilocos Sur
          </LocalizedText></p>
          <h1 id="home-heading" className="civic-ledger-hero__title">
            <LocalizedText>File and follow community complaints
          </LocalizedText></h1>
          <p className="civic-ledger-hero__description">
            <LocalizedText>Report a concern in Lidlidda, check its status, and learn what happens after filing.
          </LocalizedText></p>
          <div className="civic-ledger-hero__actions">
            <ButtonLink href="/sign-in" variant="primary" size="hero" className="civic-ledger-hero__action civic-ledger-hero__action--primary">
              <LocalizedText>File a complaint</LocalizedText>
            </ButtonLink>
            <ButtonLink href="/track" variant="secondary" size="hero" className="civic-ledger-hero__action civic-ledger-hero__action--secondary">
              <LocalizedText>Track a complaint</LocalizedText>
            </ButtonLink>
          </div>
          <p className="civic-ledger-hero__note">
            <LocalizedText>Public tracking shows a limited status summary when enabled for a record.
          </LocalizedText></p>
        </div>

        <div className="civic-ledger-hero__art" aria-hidden="true">
          <Image
            src="/images/complaint-ledger.svg"
            alt=""
            width={640}
            height={410}
            priority
            className="h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
