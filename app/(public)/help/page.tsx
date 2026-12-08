import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, ArrowRight } from "lucide-react";
import { PageIntro, PageBody, Panel, SectionHead, IconRow } from "@/components/ui/page";
import { StatusFlow } from "@/components/graphics/status-flow";
import { RouteIllustration } from "@/components/graphics/illustrations";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Help and Support | BaraAction",
};

/**
 * Three categories, four items each. Longer explanations live on the pages
 * these link to; this page is an index, not a manual.
 */
const topics = [
  {
    title: "Filing",
    items: [
      ["Creating a resident account", "/register"],
      ["What to prepare before filing", "/how-to-file"],
      ["Filing for someone else", "/how-to-file#walk-in"],
      ["Filing anonymously", "/how-to-file"],
    ],
  },
  {
    title: "Tracking",
    items: [
      ["Reading your tracking number", "/track"],
      ["What each status means", "#statuses"],
      ["Notifications and updates", "/resident"],
      ["Reopening a resolved complaint", "#statuses"],
    ],
  },
  {
    title: "Account",
    items: [
      ["Sign-in problems", "/sign-in"],
      ["Updating your details", "/resident"],
      ["Data and privacy requests", "/privacy"],
      ["Contacting the office", "#contact"],
    ],
  },
];

/**
 * Only the states the diagram cannot explain on its own. Submitted through
 * Resolved are in the picture; these are the three that end or restart a
 * record, and the one that asks both parties to appear.
 */
const statusDefinitions = [
  [
    "Hearing Scheduled",
    "A hearing is recorded for the case. Public tracking does not show its date or venue; contact the barangay office for those details.",
  ],
  ["Rejected", "The case is marked as not accepted. Public tracking does not show a reason; contact the barangay office for any details recorded."],
  ["Closed", "A legacy label for a case marked closed. Contact the barangay office for case-specific details."],
  ["Reopened", "The resident reported that the concern persisted and the case was reopened. Contact the barangay office for current handling."],
];

export default function HelpPage() {
  return (
    <>
      <PageIntro
        eyebrow="Support"
        title="Help and support"
        description="Answers to the common questions, and the people to call when the answer is not here."
        aside={
          <Link
            href="/track"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-tint bg-surface px-4 text-[13.5px] font-medium text-text-primary shadow-xs transition-colors hover:bg-tint-25"
          >
            <LocalizedText>Track a complaint
            </LocalizedText><ArrowRight size={15} aria-hidden="true" />
          </Link>
        }
      />

      <PageBody>
        <div className="grid items-stretch gap-3 md:grid-cols-3">
          {topics.map((topic) => (
            <Panel key={topic.title} tint="soft" className="h-full">
              <h2 className="text-[13px] font-medium text-accent-700">
                <LocalizedText>{topic.title}</LocalizedText>
              </h2>
              <ul className="mt-3 space-y-0.5">
                {topic.items.map(([label, href]) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="flex min-h-9 items-center gap-2 rounded-md py-1.5 text-[13px] text-text-secondary transition-colors hover:text-accent-700"
                    >
                      <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--tint-400)]" aria-hidden="true" />
                      <LocalizedText>{label}</LocalizedText>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>

        <div id="statuses" className="mt-12 scroll-mt-28 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <section>
            <SectionHead
              eyebrow="Reference"
              title="What each status means"
              description="The flow, plus the states that end, restart, or pause a record for a hearing."
            />

            <div className="mt-5 rounded-lg border border-border bg-surface p-4 shadow-xs sm:p-5">
              <StatusFlow />
            </div>

            <dl className="mt-5 grid gap-x-6 gap-y-0 sm:grid-cols-2">
              {statusDefinitions.map(([status, meaning]) => (
                <div
                  key={status}
                  className="flex flex-col gap-0.5 border-b border-border py-2.5"
                >
                  <dt className="text-[12.5px] font-semibold text-text-primary"><LocalizedText>{status}</LocalizedText></dt>
                  <dd className="text-[12.5px] leading-relaxed text-text-muted"><LocalizedText>{meaning}</LocalizedText></dd>
                </div>
              ))}
            </dl>
          </section>

          <aside id="contact" className="scroll-mt-28 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-lg border border-border-tint bg-surface p-5 shadow-xs">
              <RouteIllustration className="w-full max-w-[200px]" />
              <h2 className="mt-4 text-[15px] font-semibold text-text-primary">
                <LocalizedText>Talk to the Municipal Office
              </LocalizedText></h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>For anything the barangay cannot settle.
              </LocalizedText></p>
              <ul className="mt-4 space-y-3 text-[13px]">
                <li>
                  <IconRow icon={<MapPin size={15} aria-hidden="true" />}>
                    <span className="text-text-secondary">
                      <LocalizedText>DILG Municipal Office, Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
                    </LocalizedText></span>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Phone size={15} aria-hidden="true" />}>
                    <a href="tel:+63776330100" className="tnum text-text-secondary hover:text-text-primary hover:underline">
                      <LocalizedText>(077) 633-0100
                    </LocalizedText></a>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Mail size={15} aria-hidden="true" />}>
                    <a href="mailto:complaints@lidlidda.gov.ph" className="break-all text-text-secondary hover:text-text-primary hover:underline">
                      <LocalizedText>complaints@lidlidda.gov.ph
                    </LocalizedText></a>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Clock size={15} aria-hidden="true" />}>
                    <span className="text-text-secondary"><LocalizedText>Monday to Friday, 8:00 AM to 5:00 PM</LocalizedText></span>
                  </IconRow>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
