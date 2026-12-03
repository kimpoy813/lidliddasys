import type { Metadata } from "next";
import Link from "next/link";
import { Check, AlertCircle, Clock, MapPin, ArrowRight } from "lucide-react";
import { PageIntro, PageBody, Panel, SectionHead } from "@/components/ui/page";

export const metadata: Metadata = {
  title: "How to File a Complaint | BaraAction",
};

const requirements = [
  "Your full name and contact number (unless filing anonymously)",
  "The barangay where the incident occurred",
  "A clear description of the complaint",
  "Date and location of the incident",
  "Supporting evidence such as photographs, if available",
];

const onlineSteps = [
  "Sign in to your resident account, or create one if you are a first-time user.",
  "Select File a Complaint and complete the four-step form.",
  "Review your information and submit the complaint.",
  "Save the tracking number displayed after submission.",
];

const categories: [string, string][] = [
  ["Road and Drainage", "Damaged roads, clogged canals, flooding"],
  ["Waste Management", "Uncollected garbage, illegal dumping"],
  ["Street Lighting", "Non-functional or damaged streetlights"],
  ["Water Supply", "Low pressure, service interruptions"],
  ["Public Safety", "Safety hazards and concerns"],
  ["Noise and Nuisance", "Disturbance beyond permitted hours"],
  ["Sanitation", "Stagnant water, septic and sanitation concerns"],
  ["Public Infrastructure", "Damaged public facilities"],
  ["Animal Control", "Stray animals and related concerns"],
  ["Other", "Concerns not covered by the categories above"],
];

const afterFiling = [
  ["Validation", "The Barangay Administrator reviews the complaint details."],
  ["Assignment", "The complaint is assigned to appropriate personnel."],
  ["Action", "Actions taken are documented in the complaint record."],
  ["Resolution", "The complaint is marked resolved and the complainant is notified."],
];

/** Numbered step row used inside the filing panels. */
function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 space-y-2.5">
      {steps.map((step, i) => (
        <li key={step} className="flex gap-3">
          <span
            className="tnum mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-50 text-[11px] font-semibold text-accent-700"
            aria-hidden="true"
          >
            {i + 1}
          </span>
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
        description="Complaints may be filed online through the resident portal or in person at your barangay hall. Both channels create a single complaint record with a unique tracking number."
        aside={
          <Link
            href="/sign-in"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13.5px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover"
          >
            File a complaint
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        }
      />

      <PageBody>
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
          <div className="space-y-5">
            {/* Online */}
            <Panel>
              <div className="flex items-start gap-3">
                <span className="tnum flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-50 text-[13px] font-semibold text-accent-700">
                  1
                </span>
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-text-primary">
                    File online
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-text-muted">
                    Takes about five minutes. You will need the details of the
                    incident.
                  </p>
                </div>
              </div>
              <StepList steps={onlineSteps} />
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <Link
                  href="/sign-in"
                  className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-primary-hover"
                >
                  Sign in to file
                </Link>
                <Link
                  href="/register"
                  className="text-[13px] font-medium text-brand-blue hover:underline"
                >
                  Create an account
                </Link>
              </div>
            </Panel>

            {/* Walk-in */}
            <Panel className="scroll-mt-24" >
              <div id="walk-in" className="scroll-mt-24">
                <div className="flex items-start gap-3">
                  <span className="tnum flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-50 text-[13px] font-semibold text-accent-700">
                    2
                  </span>
                  <div>
                    <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-text-primary">
                      File at your barangay hall
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-text-muted">
                      A Barangay Administrator will record the complaint for you.
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-text-secondary">
                  Visit the barangay hall where the incident occurred during
                  office hours. A Barangay Administrator will record your
                  complaint and provide a printed acknowledgment with your
                  tracking number.
                </p>

                <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  What to bring
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {requirements.map((req) => (
                    <li key={req} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--success-50)]">
                        <Check
                          size={10}
                          strokeWidth={3}
                          className="text-[var(--success-700)]"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="text-[13px] leading-relaxed text-text-secondary">
                        {req}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[var(--warning-200)] bg-warning-50 px-3 py-2.5">
                  <AlertCircle
                    size={15}
                    className="mt-0.5 shrink-0 text-[var(--warning-600)]"
                    aria-hidden="true"
                  />
                  <p className="text-[12.5px] leading-relaxed text-[var(--warning-700)]">
                    For emergencies or immediate threats to public safety,
                    contact your barangay office or the appropriate emergency
                    service directly. BaraAction is not an emergency response
                    system.
                  </p>
                </div>
              </div>
            </Panel>

            {/* Categories */}
            <div id="categories" className="scroll-mt-24 pt-2">
              <SectionHead
                title="Complaint categories"
                description="Choose the category closest to your concern. The barangay may recategorize the complaint during review."
              />
              <div className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-[38%]">Category</th>
                      <th>Examples</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(([name, examples]) => (
                      <tr key={name}>
                        <td className="font-medium">{name}</td>
                        <td className="text-text-secondary">{examples}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Aside */}
          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div id="after-filing" className="scroll-mt-24">
              <Panel>
                <h2 className="text-[15px] font-semibold text-text-primary">
                  What happens after filing
                </h2>
                <ol className="mt-4 space-y-4">
                  {afterFiling.map(([title, desc], i) => (
                    <li key={title} className="relative flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-[var(--gray-50)] text-[11px] font-semibold text-text-secondary">
                          {i + 1}
                        </span>
                        {i < afterFiling.length - 1 && (
                          <span
                            className="mt-1 w-px flex-1 bg-border"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="pb-1">
                        <h3 className="text-[13px] font-semibold text-text-primary">
                          {title}
                        </h3>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-text-muted">
                          {desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Panel>
            </div>

            <Panel>
              <h2 className="text-[15px] font-semibold text-text-primary">
                Office hours
              </h2>
              <div className="mt-3 space-y-2.5">
                <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-text-secondary">
                  <Clock
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  Monday to Friday, 8:00 AM to 5:00 PM, except public holidays.
                </p>
                <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-text-secondary">
                  <MapPin
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  Your respective barangay hall, Municipality of Lidlidda.
                </p>
              </div>
            </Panel>
          </div>
        </div>
      </PageBody>
    </>
  );
}
