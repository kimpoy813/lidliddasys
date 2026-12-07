import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, PageBody, SectionHead, ArrowLink } from "@/components/ui/page";
import { OrdinanceDirectory } from "@/components/public/ordinance-directory";
import { OrdinanceReferenceNote } from "@/components/ordinance/ordinance-reference-note";
import { OrdinanceStatusBadge } from "@/components/ordinance/ordinance-card";
import { getBarangays, getOrdinances } from "@/lib/repository";
import { formatFine } from "@/lib/ordinances";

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

  const live = ordinances.filter((o) => o.status !== "Repealed");
  const municipal = live.filter((o) => o.enactingBody === "Sangguniang Bayan");
  const barangayLaws = live.filter((o) => o.enactingBody === "Sangguniang Barangay");
  const covering = new Set(barangayLaws.map((o) => o.barangayId));
  const highestMunicipal = Math.max(
    ...municipal.flatMap((o) => o.penalties.map((p) => p.fineCentavos ?? 0)),
    0
  );

  return (
    <>
      <PageIntro
        eyebrow="Reference"
        title="Ordinances and penalties"
        description="What applies in each barangay, and what a violation carries."
        aside={
          <div className="flex flex-col gap-2 border-l border-field-line pl-5 text-[12px] text-[var(--paper-200)]">
            <span className="font-mono text-[10px] tracking-[0.04em] text-[var(--accent-200)]">
              on file
            </span>
            <span>
              <span className="docket-figure text-[26px] text-[var(--paper-50)]">
                {live.length}
              </span>{" "}
              in force or approved
            </span>
            <span className="num text-[11.5px]">
              {municipal.length} municipal / {barangayLaws.length} barangay
            </span>
          </div>
        }
      />

      <PageBody>
        {/*
          The two facts that make the rest of the page readable: a barangay
          cannot fine more than ₱1,000, and a municipal ordinance cannot fine
          more than ₱2,500. Stated as a strip, not as prose.
        */}
        <div className="docket grid-cols-1 rounded-sm sm:grid-cols-3">
          <div>
            <p className="docket-head">Barangay ordinance cap</p>
            <p className="docket-figure mt-2 text-[24px]">₱1,000</p>
            <p className="mt-1.5 text-[12px] leading-snug text-text-muted">
              RA 7160 §391(a)(14), plus not more than 30 days
            </p>
          </div>
          <div>
            <p className="docket-head">Municipal ordinance cap</p>
            <p className="docket-figure mt-2 text-[24px]">₱2,500</p>
            <p className="mt-1.5 text-[12px] leading-snug text-text-muted">
              RA 7160 §447(a)(1)(iii), or up to six months, or both
            </p>
          </div>
          <div>
            <p className="docket-head">Barangays with their own ordinances</p>
            <p className="docket-figure mt-2 text-[24px]">
              {covering.size}
              <span className="ml-1 font-sans text-[13.5px] font-medium text-text-muted">
                of {barangays.filter((b) => b.active).length}
              </span>
            </p>
            <p className="mt-1.5 text-[12px] leading-snug text-text-muted">
              Municipal ordinances apply everywhere
            </p>
          </div>
        </div>

        <div className="mt-10">
          <SectionHead
            eyebrow="Directory"
            title="What applies in your barangay"
            action={<ArrowLink href="/how-to-file#categories">Complaint categories</ArrowLink>}
          />
          <div className="mt-6">
            <OrdinanceDirectory ordinances={ordinances} barangays={barangays} />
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
              <li key={step.title} className="border border-border border-t-2 border-t-[var(--accent-600)] bg-surface p-4">
                <span className="docket-no">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-[13.5px] font-semibold text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-text-secondary">{step.body}</p>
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
          <div className="border border-border-tint border-l-2 border-l-[var(--gold-500)] bg-tint-25 p-5 sm:p-6">
            <h2 id="ordinance-limits" className="font-mono text-[11px] tracking-[0.04em] text-text-muted">
              If you are told to pay a fine
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              Nothing here can demand more than{" "}
              <span className="num font-semibold text-text-primary">
                {formatFine(highestMunicipal)}
              </span>{" "}
              for a municipal ordinance or{" "}
              <span className="num font-semibold text-text-primary">₱1,000</span>{" "}
              for a barangay one. Above that, ask for the certified copy.
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              Pay the treasurer and keep the receipt. A tanod may cite you, but
              may not take cash or detain you. Only a court imposes imprisonment.
            </p>
            <Link
              href="/help"
              className="mt-4 inline-flex text-[13.5px] font-medium text-accent-700 hover:underline"
            >
              Where to raise a concern about enforcement
            </Link>
          </div>

          <div className="border border-border bg-surface p-5">
            <h2 className="font-mono text-[11px] tracking-[0.04em] text-text-muted">
              Statuses in this directory
            </h2>
            <dl className="mt-3.5 space-y-3 text-[13.5px]">
              {[
                { status: "In force" as const, text: "Can be cited today." },
                { status: "Approved" as const, text: "Posted, not yet effective." },
                { status: "Draft" as const, text: "Proposed. Nothing can be cited." },
                { status: "Repealed" as const, text: "No longer enforceable." },
              ].map((row) => (
                <div key={row.status} className="flex flex-col gap-1 border-b border-border pb-2.5 last:border-b-0 last:pb-0">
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
