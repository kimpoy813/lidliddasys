import type { Metadata } from "next";
import Link from "next/link";
import { Check, AlertCircle, Clock, MapPin, ArrowRight } from "lucide-react";
import { PageIntro, PageBody, Panel, SectionHead, ArrowLink, Marker } from "@/components/ui/page";
import { ProcessDiagram } from "@/components/graphics/process-diagram";
import { CounterIllustration } from "@/components/graphics/illustrations";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "How to File a Complaint | BaraAction",
};

const requirements = [
  "Your name and contact number, unless filing anonymously",
  "The barangay where it happened",
  "A description of the concern",
  "The date and the place",
  "Photographs or other evidence, if you have them (upload after filing)",
];

const onlineSteps = [
  "Sign in, or create an account.",
  "Fill in the three-step form.",
  "Check the summary, then submit.",
  "Keep the tracking number private; it can show a limited summary when public tracking is enabled for the record.",
  "Open the complaint details to upload supporting evidence, if needed.",
];

const categories: [string, string][] = [
  ["Road and Drainage", "Damaged roads, clogged canals, flooding"],
  ["Waste Management", "Uncollected garbage, illegal dumping"],
  ["Street Lighting", "Broken or failed streetlights"],
  ["Water Supply", "Low pressure, service interruptions"],
  ["Public Safety", "Safety hazards and concerns"],
  ["Noise and Nuisance", "Disturbance beyond permitted hours"],
  ["Sanitation", "Stagnant water, septic concerns"],
  ["Public Infrastructure", "Damaged public facilities"],
  ["Animal Control", "Stray animals and related concerns"],
  ["Other", "Anything not covered above"],
];

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 space-y-2.5">
      {steps.map((step, i) => (
        <li key={step} className="flex gap-3">
          <Marker>
            <span
              className="tnum flex h-5 w-5 items-center justify-center rounded-full bg-tint-200 text-[11px] font-semibold text-accent-700"
              aria-hidden="true"
            >
              {i + 1}
            </span>
          </Marker>
          <span className="text-[13.5px] leading-relaxed text-text-secondary">
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function HowToFilePage() {
  return (
    <>
      <PageIntro
        eyebrow="Procedure"
        title="How to file a complaint"
        description="Online and walk-in complaints use the same case workflow. Each record receives its own tracking number."
        aside={
          <Link
            href="/sign-in"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13.5px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover"
          >
            <LocalizedText>File a complaint
            </LocalizedText><ArrowRight size={15} aria-hidden="true" />
          </Link>
        }
      />

      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          {/* Online */}
          <Panel tint="soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-medium text-accent-700">
                  <LocalizedText>Online
                </LocalizedText></p>
                <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.018em] text-text-primary">
                  <LocalizedText>File from the resident portal
                </LocalizedText></h2>
                <p className="on-tint-muted mt-1 text-[13px]">
                  <LocalizedText>About five minutes.
                </LocalizedText></p>
              </div>
              <span className="tnum shrink-0 rounded-md bg-surface px-2 py-1 text-[11px] font-semibold text-text-muted">
                <LocalizedText>~5 min
              </LocalizedText></span>
            </div>

            <StepList steps={onlineSteps} />

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border-tint pt-4">
              <Link
                href="/sign-in"
                className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-primary-hover"
              >
                <LocalizedText>Sign in to file
              </LocalizedText></Link>
              <Link href="/register" className="text-[13px] font-medium text-brand-blue hover:underline">
                <LocalizedText>Create an account
              </LocalizedText></Link>
            </div>
          </Panel>

          {/* Walk-in */}
          <div id="walk-in" className="scroll-mt-28">
            <Panel>
              <CounterIllustration className="mb-4 w-full max-w-[280px]" />
              <p className="text-[12px] font-medium text-text-muted">
                <LocalizedText>In person
              </LocalizedText></p>
              <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.018em] text-text-primary">
                <LocalizedText>Or at your barangay hall
              </LocalizedText></h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>An administrator records it for you and hands you a printed
                acknowledgment.
              </LocalizedText></p>

              <h3 className="mt-5 text-[12px] font-medium text-text-muted">
                <LocalizedText>What to bring
              </LocalizedText></h3>
              <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                {requirements.map((req) => (
                  <li key={req} className="flex gap-2">
                    <Marker>
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--success-50)]">
                        <Check size={10} strokeWidth={3} className="text-[var(--success-700)]" aria-hidden="true" />
                      </span>
                    </Marker>
                    <span className="text-[12.5px] leading-relaxed text-text-secondary">{req}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-start gap-2 rounded-md border border-[var(--warning-200)] bg-warning-50 px-3 py-2.5">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-[var(--warning-600)]" aria-hidden="true" />
                <p className="text-[14px] leading-relaxed text-[var(--warning-700)]">
                  <LocalizedText>Not an emergency service. Call your barangay office or emergency
                  services for immediate danger.
                </LocalizedText></p>
              </div>
            </Panel>
          </div>
        </div>

        {/* Process — one diagram replaces four paragraphs */}
        <section id="after-filing" className="mt-10 scroll-mt-28">
          <div className="rounded-lg border border-border bg-surface px-5 py-7 shadow-xs sm:px-8">
            <SectionHead
              title="What happens after you file"
              description="Status changes create dated timeline entries. Public tracking shows available status and date entries only."
              action={<ArrowLink href="/track"><LocalizedText>Track a complaint</LocalizedText></ArrowLink>}
            />
            <div className="mt-6 rounded-lg border border-border-tint bg-surface p-4 sm:p-6">
              <ProcessDiagram />
            </div>
          </div>
        </section>

        {/* Categories — compact two-column list, not a ten-row table */}
        <section id="categories" className="mt-10 scroll-mt-28">
          <SectionHead
            eyebrow="Reference"
            title="Pick the closest category"
            description="The barangay may recategorize during review. Nothing is lost if you choose the wrong one."
          />
          <dl className="mt-5 grid gap-x-8 gap-y-0 sm:grid-cols-2">
            {categories.map(([name, examples]) => (
              <div
                key={name}
                className="flex flex-col gap-0.5 border-b border-border py-2.5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
              >
                <dt className="text-[13px] font-semibold text-text-primary">{name}</dt>
                <dd className="text-[12.5px] leading-relaxed text-text-muted">{examples}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Office hours — a strip, not a card */}
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg border border-border bg-surface px-5 py-4 shadow-xs">
          <p className="flex items-center gap-2 text-[13px] text-text-secondary">
            <Clock size={15} className="text-text-muted" aria-hidden="true" />
            <span className="font-medium text-text-primary"><LocalizedText>Mon to Fri</LocalizedText></span> <LocalizedText>8:00 AM to 5:00 PM
          </LocalizedText></p>
          <p className="flex items-center gap-2 text-[13px] text-text-secondary">
            <MapPin size={15} className="text-text-muted" aria-hidden="true" />
            <LocalizedText>Your barangay hall, Municipality of Lidlidda
          </LocalizedText></p>
        </div>
      </PageBody>
    </>
  );
}
