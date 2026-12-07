import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail, ShieldCheck } from "lucide-react";
import { ServiceDirectory } from "@/components/public/service-directory";
import { PointList, IconRow } from "@/components/ui/page";
import { ProcessDiagram } from "@/components/graphics/process-diagram";
import { MarkCrest } from "@/components/brand/mark";
import { MunicipalSeal } from "@/components/brand/seal";
import { getBarangays, getComplaints } from "@/lib/repository";

/**
 * The four answers a first-time visitor actually asks, cut to a sentence each.
 * The long-form versions live on /help.
 */
const faqs = [
  {
    q: "Who may file?",
    a: "Any resident of a participating barangay, online or in person. Anonymous filing is allowed.",
  },
  {
    q: "What do I need?",
    a: "The barangay, a description, the date and place, and photos if you have them.",
  },
  {
    q: "How long does it take?",
    a: "It depends. Sign in or check your status online. Your barangay office can also help.",
  },
  {
    q: "Who can see it?",
    a: "The barangay handling it and the DILG Municipal Office, under the Data Privacy Act.",
  },
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);
  const activeBarangays = barangays.filter((b) => b.active).length;
  const filedRecords = complaints.length;
  const resolved = complaints.filter((c) =>
    ["Resolved", "Closed"].includes(c.status)
  ).length;
  const resolvedShare =
    filedRecords > 0 ? Math.round((resolved / filedRecords) * 100) : 0;

  return (
    <>
      {/* Masthead — the institutional plate. The seal, the municipal line,
          the headline, and a docket of real figures. This is the top of a
          document, so it is full-bleed and closes on the gold hairline. */}
      <section className="on-field relative overflow-hidden bg-field">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          aria-hidden="true"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--paper-50) 1px, transparent 1px)",
            backgroundSize: "96px 100%",
          }}
        />
        <div className="relative mx-auto max-w-[1180px] px-5 pb-14 pt-12 sm:px-8 lg:pb-16 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16">
            <div>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tracking-[0.02em] text-[var(--accent-200)]">
                <span className="live-dot" aria-hidden="true" />
                <span>Official complaint service</span>
                <span className="text-[var(--gold-500)]" aria-hidden="true">
                  /
                </span>
                <span>Lidlidda, Ilocos Sur</span>
              </p>

              <h1 className="rise mt-6 text-[42px] font-semibold leading-[0.98] tracking-[-0.038em] text-[var(--paper-50)] sm:text-[54px] lg:text-[60px]">
                Report a concern.
                <br />
                <span className="text-[var(--accent-300)]">Watch it get fixed.</span>
              </h1>

              <p className="rise rise-2 mt-6 max-w-[44ch] text-[16px] leading-[1.6] text-[var(--paper-200)]">
                One record from the first message to the last action. You get a
                tracking number and can follow every step.
              </p>

              <div className="rise rise-2 mt-8 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/sign-in"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-[var(--paper-50)] bg-[var(--paper-50)] px-5 text-[14px] font-semibold text-[var(--navy-800)] transition-colors hover:bg-[var(--paper-200)]"
                >
                  File a complaint
                  <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex h-11 items-center justify-center rounded-sm border border-[var(--field-line)] bg-transparent px-5 text-[14px] font-semibold text-[var(--paper-50)] transition-colors hover:border-[var(--accent-300)] hover:bg-[var(--navy-700)]"
                >
                  Track a complaint
                </Link>
              </div>

              {/* A docket: the real counts, ruled, in mono. */}
              <dl className="rise rise-3 mt-10 grid max-w-[440px] grid-cols-3 border-t border-field-line pt-5">
                {[
                  { value: activeBarangays, label: "barangays", sub: "participating" },
                  { value: filedRecords, label: "records", sub: "on file" },
                  { value: `${resolvedShare}%`, label: "resolved", sub: "or closed" },
                ].map((stat, i) => (
                  <div key={stat.label} className={i > 0 ? "border-l border-field-line pl-5" : ""}>
                    <dt className="font-mono text-[10px] tracking-[0.04em] text-[var(--accent-200)]">
                      {stat.label}
                    </dt>
                    <dd>
                      <span className="docket-figure mt-2 block text-[27px] text-[var(--paper-50)]">
                        {stat.value}
                      </span>
                      <span className="mt-1 block text-[11.5px] leading-tight text-[var(--paper-200)]">
                        {stat.sub}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Never expose an actual filing or its tracking secret here. */}
            <div className="relative flex flex-col items-center">
              <MarkCrest size={152} />
              <p className="mt-5 flex items-center gap-2 font-mono text-[10px] tracking-[0.04em] text-[var(--accent-200)]">
                <MunicipalSeal size={20} className="bg-white/95" />
                <span>Operated by the Municipality of Lidlidda</span>
              </p>
              <div className="mt-7 w-full max-w-[330px] border border-field-line bg-field-inset p-4">
                <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--paper-50)]">
                  <ShieldCheck size={17} strokeWidth={1.75} className="text-[var(--gold-400)]" aria-hidden="true" />
                  Your complaint stays private
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--paper-200)]">
                  Keep your tracking number private. Anyone with it can check the
                  complaint&rsquo;s status.
                </p>
              </div>
            </div>
          </div>
        </div>
        <span className="block h-[2px] w-full bg-[var(--gold-500)]" aria-hidden="true" />
      </section>

      {/* Services — the paper ground. A framed search over real services. */}
      <section
        id="services"
        aria-labelledby="services-heading"
        className="mx-auto max-w-[1180px] px-5 pb-16 pt-14 sm:px-8 lg:pb-20 lg:pt-16"
      >
        <div className="max-w-xl">
          <p className="section-mark">
            <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
            Start here
          </p>
          <h2
            id="services-heading"
            className="mt-2.5 text-[30px] font-semibold leading-[1.1] tracking-[-0.028em] text-text-primary sm:text-[34px]"
          >
            What do you need to do?
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-text-secondary">
            Seven services, all of them real routes. Search, or pick the one that
            matches what you came for.
          </p>
        </div>
        <ServiceDirectory />
      </section>

      {/* Process — a ruled band. The four stages, and the two ways in. */}
      <section aria-labelledby="process-heading" className="band-tint">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-start lg:gap-14">
            <div>
              <p className="section-mark">
                <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
                How it works
              </p>
              <h2
                id="process-heading"
                className="mt-2.5 text-[30px] font-semibold leading-[1.1] tracking-[-0.028em] text-text-primary sm:text-[34px]"
              >
                Four stages, one record
              </h2>
              <p className="mt-3.5 max-w-[44ch] text-[14.5px] leading-relaxed text-text-secondary">
                Online and walk-in complaints enter the same queue. Every stage is
                written down, and the history is append-only.
              </p>
              <Link
                href="/how-to-file"
                className="group mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-accent-700 hover:underline"
              >
                How to file
                <ArrowRight size={14} strokeWidth={2} className="nudge-arrow" aria-hidden="true" />
              </Link>

              <div className="mt-9 border border-border bg-surface">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                  <h3 className="text-[13.5px] font-semibold text-text-primary">
                    Online through the resident portal
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] tracking-[0.03em] text-[var(--success-700)]">
                    <span className="h-1.5 w-1.5 bg-[var(--success-600)]" aria-hidden="true" />
                    Available
                  </span>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[13.5px] leading-relaxed text-text-secondary">
                    Register once, file your complaint, and follow its status.
                  </p>
                  <Link
                    href="/register"
                    className="group mt-2 inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700 hover:underline"
                  >
                    Create an account
                    <ArrowRight size={13} strokeWidth={2} className="nudge-arrow" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="mt-px border border-border bg-surface">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                  <h3 className="text-[13.5px] font-semibold text-text-primary">
                    Walk-in at the barangay hall
                  </h3>
                  <span className="shrink-0 font-mono text-[10px] tracking-[0.03em] text-text-muted">
                    Office hours
                  </span>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[13.5px] leading-relaxed text-text-secondary">
                    An administrator records it for you and prints your acknowledgment.
                  </p>
                  <Link
                    href="/how-to-file#walk-in"
                    className="group mt-2 inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700 hover:underline"
                  >
                    Walk-in requirements
                    <ArrowRight size={13} strokeWidth={2} className="nudge-arrow" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="border border-border bg-surface p-5 sm:p-7">
              <ProcessDiagram />
            </div>
          </div>
        </div>
      </section>

      {/* Accountability — the paper ground. What the record guarantees. */}
      <section
        aria-labelledby="accountability-heading"
        className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-20"
      >
        <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-16">
          <div>
            <p className="section-mark">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              Your record
            </p>
            <h2
              id="accountability-heading"
              className="mt-2.5 max-w-[26ch] text-[30px] font-semibold leading-[1.1] tracking-[-0.028em] text-text-primary sm:text-[34px]"
            >
              You see what the barangay sees
            </h2>
            <PointList
              className="mt-7"
              points={[
                {
                  title: "One tracking number",
                  body: "The same number online, at the hall, and on every notice.",
                },
                {
                  title: "Nothing is erased",
                  body: "Status history is append-only, so the audit trail is worth reading.",
                },
                {
                  title: "Your barangay only",
                  body: "Records stay inside the barangay handling them, with municipal oversight.",
                },
              ]}
            />
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/about" className="text-[13.5px] font-semibold text-accent-700 hover:underline">
                About the system
              </Link>
              <Link href="/privacy" className="text-[13.5px] font-semibold text-accent-700 hover:underline">
                Privacy notice
              </Link>
            </div>
          </div>

          <aside>
            <div className="border border-border bg-surface">
              <div className="border-b border-border bg-tint-25 px-4 py-2.5">
                <h2 className="font-mono text-[10px] tracking-[0.05em] text-text-muted">
                  Municipal Hall
                </h2>
              </div>
              <address className="space-y-3.5 px-4 py-4 text-[13.5px] not-italic leading-relaxed">
                <IconRow icon={<MapPin size={15} strokeWidth={1.75} aria-hidden="true" />}>
                  <span className="text-text-secondary">
                    Poblacion, Lidlidda
                    <br />
                    Ilocos Sur
                  </span>
                </IconRow>
                <IconRow icon={<Phone size={15} strokeWidth={1.75} aria-hidden="true" />}>
                  <a
                    href="tel:+63776330100"
                    className="num text-text-secondary hover:text-text-primary hover:underline"
                  >
                    (077) 633-0100
                  </a>
                </IconRow>
                <IconRow icon={<Mail size={15} strokeWidth={1.75} aria-hidden="true" />}>
                  <a
                    href="mailto:complaints@lidlidda.gov.ph"
                    className="break-all text-text-secondary hover:text-text-primary hover:underline"
                  >
                    complaints@lidlidda.gov.ph
                  </a>
                </IconRow>
              </address>
              <p className="border-t border-border px-4 py-3 text-[12px] text-text-muted">
                Monday to Friday, 8:00 AM to 5:00 PM
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* Questions — a ruled band, with the answers as a numbered ledger. */}
      <section aria-labelledby="faq-heading" className="band-tint">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="section-mark">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              Questions
            </p>
            <h2
              id="faq-heading"
              className="mt-2.5 text-[30px] font-semibold leading-[1.1] tracking-[-0.028em] text-text-primary sm:text-[34px]"
            >
              The short answers
            </h2>
          </div>

          <div className="mt-7 overflow-hidden border border-border bg-surface">
            {faqs.map((faq, i) => (
              <details
                key={faq.q}
                className="group border-b border-border last:border-b-0"
                open={i === 0}
              >
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3.5 px-4 py-3.5 text-[14px] font-semibold text-text-primary">
                  <span className="docket-no" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">{faq.q}</span>
                  <span
                    className="shrink-0 font-mono text-[16px] font-normal leading-none text-text-muted transition-transform duration-150 group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[70ch] pb-4 pl-[55px] pr-4 text-[13.5px] leading-[1.7] text-text-secondary">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
          <Link
            href="/help"
            className="group mt-4 inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700 hover:underline"
          >
            All help topics
            <ArrowRight size={14} strokeWidth={2} className="nudge-arrow" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
