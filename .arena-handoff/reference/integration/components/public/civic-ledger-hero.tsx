import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

/** Proposed homepage-only component. Keep ServiceDirectory mounted immediately below. */
export function CivicLedgerHero() {
  return (
    <section aria-labelledby="civic-hero-title" className="civic-ledger-hero">
      <div className="civic-ledger-hero__inner">
        <div className="civic-ledger-hero__copy">
          <p className="civic-ledger-hero__context"><LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText></p>
          <h1 id="civic-hero-title"><LocalizedText>File and follow community complaints</LocalizedText></h1>
          <p className="civic-ledger-hero__lede"><LocalizedText>Report a concern in Lidlidda, check its status, and learn what happens after filing.</LocalizedText></p>
          <div className="civic-ledger-hero__actions">
            <Link href="/sign-in" className="civic-ledger-hero__primary"><LocalizedText>File a complaint</LocalizedText><ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/track" className="civic-ledger-hero__secondary"><LocalizedText>Track a complaint</LocalizedText></Link>
          </div>
          <p className="civic-ledger-hero__note"><LocalizedText>Public tracking shows a limited status summary when enabled for a record.</LocalizedText></p>
        </div>
        <div className="civic-ledger-hero__art" aria-hidden="true">
          <Image src="/images/complaint-ledger.svg" alt="" width={640} height={410} priority unoptimized className="civic-ledger-hero__image" />
        </div>
      </div>
    </section>
  );
}
