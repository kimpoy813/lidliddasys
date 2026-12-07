import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, ArrowRight } from "lucide-react";
import { PageIntro, PageBody, SectionHead, IconRow } from "@/components/ui/page";
import { StatusFlow } from "@/components/graphics/status-flow";
import { RouteIllustration } from "@/components/graphics/illustrations";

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
    "Both parties are asked to appear before the barangay on a set date, so each side is heard before a decision is written.",
  ],
  ["Rejected", "Not accepted. The record states why, and the barangay office can clarify."],
  ["Closed", "You confirmed the fix, or the barangay closed it after documenting one."],
  ["Reopened", "You reported the issue is still there. It returns to review."],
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
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-border-tint bg-surface px-4 text-[13.5px] font-medium text-text-primary transition-colors hover:bg-tint-25"
          >
            Track a complaint
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        }
      />

      <PageBody>
        <div className="grid items-stretch gap-4 md:grid-cols-3">
          {/* An index column: a ruled head, then one link per row with a dotted
              leader, the way a printed contents page is set. */}
          {topics.map((topic) => (
            <div key={topic.title} className="border border-border bg-surface">
              <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.04em] text-text-secondary">
                {topic.title}
              </h2>
              <ul>
                {topic.items.map(([label, href]) => (
                  <li key={label} className="border-b border-border-tint last:border-b-0">
                    <Link
                      href={href}
                      className="group flex min-h-[44px] items-center px-4 text-[13px] text-text-secondary transition-colors hover:bg-tint-25 hover:text-text-primary"
                    >
                      <span className="leader-row w-full">
                        <span>{label}</span>
                        <span className="leader-dots" aria-hidden="true" />
                        <ArrowRight
                          size={12}
                          className="text-text-faint transition-colors group-hover:text-accent-700"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div id="statuses" className="mt-12 scroll-mt-28 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <section>
            <SectionHead
              eyebrow="Reference"
              title="What each status means"
              description="The flow, plus the states that end, restart, or pause a record for a hearing."
            />

            <div className="mt-5 border border-border bg-tint-25 p-4 sm:p-5">
              <StatusFlow />
            </div>

            <dl className="mt-5 grid gap-x-6 gap-y-0 sm:grid-cols-2">
              {statusDefinitions.map(([status, meaning]) => (
                <div
                  key={status}
                  className="flex flex-col gap-0.5 border-b border-border-tint py-2.5"
                >
                  <dt className="text-[12.5px] font-semibold text-text-primary">{status}</dt>
                  <dd className="text-[12.5px] leading-relaxed text-text-muted">{meaning}</dd>
                </div>
              ))}
            </dl>
          </section>

          <aside id="contact" className="scroll-mt-28 lg:sticky lg:top-24 lg:self-start">
            <div className="border border-border bg-surface">
              <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
                Municipal Office
              </h2>
              <div className="px-4 pt-4">
                <RouteIllustration className="w-full max-w-[170px]" />
                <p className="mt-3 text-[13px] leading-relaxed text-text-secondary">
                  For anything the barangay cannot settle.
                </p>
              </div>
              <ul className="mt-4 space-y-3 px-4 pb-4 text-[13px]">
                <li>
                  <IconRow icon={<MapPin size={15} aria-hidden="true" />}>
                    <span className="text-text-secondary">
                      DILG Municipal Office, Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
                    </span>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Phone size={15} aria-hidden="true" />}>
                    <a href="tel:+63776330100" className="num text-text-secondary hover:text-text-primary hover:underline">
                      (077) 633-0100
                    </a>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Mail size={15} aria-hidden="true" />}>
                    <a href="mailto:complaints@lidlidda.gov.ph" className="break-all text-text-secondary hover:text-text-primary hover:underline">
                      complaints@lidlidda.gov.ph
                    </a>
                  </IconRow>
                </li>
                <li>
                  <IconRow icon={<Clock size={15} aria-hidden="true" />}>
                    <span className="text-text-secondary">Monday to Friday, 8:00 AM to 5:00 PM</span>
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
