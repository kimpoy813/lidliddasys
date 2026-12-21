import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { PublicPageHero } from "@/components/public/public-page-hero";
import { PageBody, SectionHead, ArrowLink } from "@/components/ui/page";
import { OrdinanceDirectory } from "@/components/public/ordinance-directory";
import { OrdinanceReferenceNote } from "@/components/ordinance/ordinance-reference-note";
import { OrdinanceStatusBadge } from "@/components/ordinance/ordinance-card";
import { getBarangays, getOrdinances } from "@/lib/repository";
import { formatFine } from "@/lib/ordinances";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Ordinances and Penalties | BaraAction",
  description:
    "The municipal and barangay ordinances of Lidlidda, Ilocos Sur, which barangays each one covers, and the fine, imprisonment, or community service a violation carries.",
};

export const dynamic = "force-dynamic";

/**
 * The public ordinance directory.
 *
 * Opens with the two things a resident needs before reading a single text: the
 * ceiling the law sets on a local penalty, and the fact that these pages are
 * reference copies. Then the directory itself, filtered by barangay.
 */
export default async function OrdinancesPage() {
  const [ordinances, barangays] = await Promise.all([
    getOrdinances(),
    getBarangays(),
  ]);

  // Drafts are working records, not published references. The public directory
  // receives only entries that have been approved, are in force, or were
  // published and later repealed; the latter remain available behind the
  // explicit "Include repealed" filter.
  const published = ordinances.filter((o) => o.status !== "Draft");
  const live = published.filter((o) => o.status !== "Repealed");
  const municipal = live.filter((o) => o.enactingBody === "Sangguniang Bayan");
  const barangayLaws = live.filter((o) => o.enactingBody === "Sangguniang Barangay");
  const activeBarangays = barangays.filter((barangay) => barangay.active);
  const activeBarangayIds = new Set(activeBarangays.map((barangay) => barangay.id));
  // Historical laws remain in the archive, but they do not make an inactive
  // legacy barangay count toward the current directory's coverage total.
  const covering = new Set(
    barangayLaws
      .map((o) => o.barangayId)
      .filter((id): id is string => Boolean(id && activeBarangayIds.has(id)))
  );
  const highestMunicipal = Math.max(
    ...municipal.flatMap((o) => o.penalties.map((p) => p.fineCentavos ?? 0)),
    0
  );

  return (
    <>
      <PublicPageHero
        titleId="ordinances-heading"
        eyebrow="Reference"
        artwork="ordinances"
        title="Ordinances and penalties"
        description="What applies in each barangay, and what a violation carries."
        actions={
          <Link
            href="#ordinance-directory"
            className="civic-ledger-hero__action civic-ledger-hero__action--primary"
          >
            <LocalizedText>Browse the directory</LocalizedText>
            <ArrowDown size={15} aria-hidden="true" />
          </Link>
        }
      />

      <PageBody>
        <section id="ordinance-directory" className="scroll-mt-28">
          <SectionHead
            eyebrow="Directory"
            title="What applies in your barangay"
            action={<ArrowLink href="/how-to-file#categories"><LocalizedText>Complaint categories</LocalizedText></ArrowLink>}
          />
          <div className="mt-6">
            <OrdinanceDirectory ordinances={published} barangays={barangays} />
          </div>
        </section>

        {/*
          The two facts that make the rest of the page readable: a barangay
          cannot fine more than ₱1,000, and a municipal ordinance cannot fine
          more than ₱2,500. Stated as a strip, not as prose.
        */}
        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          <div className="bg-surface px-4 py-4">
            <p className="text-[12px] font-medium text-text-muted"><LocalizedText>Barangay ordinance cap</LocalizedText></p>
            <p className="figure mt-1.5 text-[20px] text-text-primary"><LocalizedText>₱1,000</LocalizedText></p>
            <p className="mt-1 text-[12px] leading-snug text-text-muted">
              <LocalizedText>RA 7160 §391(a)(14), plus not more than 30 days
            </LocalizedText></p>
          </div>
          <div className="bg-surface px-4 py-4">
            <p className="text-[12px] font-medium text-text-muted"><LocalizedText>Municipal ordinance cap</LocalizedText></p>
            <p className="figure mt-1.5 text-[20px] text-text-primary"><LocalizedText>₱2,500</LocalizedText></p>
            <p className="mt-1 text-[12px] leading-snug text-text-muted">
              <LocalizedText>RA 7160 §447(a)(1)(iii), or up to six months, or both
            </LocalizedText></p>
          </div>
          <div className="bg-surface px-4 py-4">
            <p className="text-[12px] font-medium text-text-muted"><LocalizedText>Barangays with their own ordinances on file</LocalizedText></p>
            <p className="figure mt-1.5 text-[20px] text-text-primary">
              {covering.size}
              <span className="ml-1 text-[13px] font-medium text-text-muted">
                <LocalizedText>of </LocalizedText>{activeBarangays.length}
              </span>
            </p>
            <p className="mt-1 text-[12px] leading-snug text-text-muted">
              <LocalizedText>Municipal ordinances apply everywhere
            </LocalizedText></p>
          </div>
        </div>

        <section className="mt-12" aria-labelledby="ordinance-process">
          <SectionHead
            eyebrow="How a local law is made"
            title="From session to enforcement"
            description="Not enforceable the day it is passed. These steps decide which date a violation is judged against."
          />
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Passed",
                body: "The sanggunian approves it and the presiding officer signs.",
              },
              {
                title: "Posted",
                body: "Posted publicly for three weeks, in English or Filipino and in the local language.",
              },
              {
                title: "Reviewed",
                body: "A barangay ordinance goes to the Sangguniang Bayan within ten days.",
              },
              {
                title: "In force",
                body: "From its effectivity date, and only then, can a violation be cited.",
              },
            ].map((step, i) => (
              <li key={step.title} className="rounded-lg border border-border bg-surface p-4">
                <span className="tnum flex h-6 w-6 items-center justify-center rounded-full bg-tint-200 text-[11.5px] font-semibold text-accent-700">
                  {i + 1}
                </span>
                <h3 className="mt-2.5 text-[13.5px] font-semibold text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/*
          The highest fine currently on file, stated as a sentence. A resident
          who is quoted ₱5,000 for a barangay violation can check this number
          before paying anything.
        */}
        <section className="mt-12 grid gap-5 lg:grid-cols-[1.4fr_1fr]" aria-labelledby="ordinance-limits">
          <div className="rounded-lg border border-border-tint bg-tint-50 p-5 sm:p-6">
            <h2 id="ordinance-limits" className="text-[19px] font-semibold tracking-[-0.018em] text-text-primary">
              <LocalizedText>If you are told to pay a fine
            </LocalizedText></h2>
            <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
              <LocalizedText>Nothing here can demand more than</LocalizedText>{" "}
              <span className="tnum font-medium text-text-primary">
                {formatFine(highestMunicipal)}
              </span>{" "}
              <LocalizedText>for a municipal ordinance or</LocalizedText>{" "}
              <span className="tnum font-medium text-text-primary"><LocalizedText>₱1,000</LocalizedText></span>{" "}
              <LocalizedText>for a barangay one. Above that, ask for the certified copy.
            </LocalizedText></p>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              <LocalizedText>Pay the treasurer and keep the receipt. A tanod may cite you, but
              may not take cash or detain you. Only a court imposes imprisonment.
            </LocalizedText></p>
            <a
              href="tel:+63776330100"
              className="mt-4 inline-flex text-[13px] font-medium text-brand-blue hover:underline"
            >
              <LocalizedText>Where to raise a concern about enforcement
            </LocalizedText></a>
          </div>

          <div className="rounded-lg border border-border bg-surface p-5">
            <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>Statuses in this directory</LocalizedText></h2>
            <dl className="mt-3.5 space-y-3 text-[13px]">
              {[
                { status: "In force" as const, text: "Can be cited today." },
                { status: "Approved" as const, text: "Posted, not yet effective." },
                { status: "Draft" as const, text: "Proposed. Nothing can be cited." },
                { status: "Repealed" as const, text: "No longer enforceable." },
              ].map((row) => (
                <div key={row.status} className="flex flex-col gap-1 border-b border-[var(--gray-100)] pb-2.5 last:border-b-0 last:pb-0">
                  <dt>
                    <OrdinanceStatusBadge status={row.status} />
                  </dt>
                  <dd className="text-text-secondary">{row.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <OrdinanceReferenceNote className="mt-10" />
      </PageBody>
    </>
  );
}
