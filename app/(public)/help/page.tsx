import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, LifeBuoy, FileQuestion, BookOpen } from "lucide-react";
import { PageIntro, PageBody, Panel, SectionHead } from "@/components/ui/page";

export const metadata: Metadata = {
  title: "Help and Support | BaraAction",
};

const topics = [
  {
    icon: FileQuestion,
    title: "Filing a complaint",
    items: [
      "How to create a resident account",
      "Required information and supporting evidence",
      "Filing on behalf of another resident",
      "Anonymous complaint filing",
    ],
  },
  {
    icon: BookOpen,
    title: "Tracking and updates",
    items: [
      "Understanding your tracking number",
      "Complaint status definitions",
      "Receiving notifications",
      "Reopening a resolved complaint",
    ],
  },
  {
    icon: LifeBuoy,
    title: "Account assistance",
    items: [
      "Resetting your password",
      "Updating contact information",
      "Deactivating your account",
      "Privacy and data requests",
    ],
  },
];

const statusDefinitions = [
  ["Submitted", "The complaint has been received and is awaiting review."],
  ["Under Review", "The Barangay Administrator is validating the complaint details."],
  ["Assigned", "The complaint has been assigned to personnel for action."],
  ["In Progress", "Action is being taken on the complaint."],
  ["Resolved", "The barangay has documented a resolution. The complainant may reopen if the issue persists."],
  ["Closed", "The complaint has been completed and closed."],
  ["Rejected", "The complaint was not accepted, with a documented reason."],
  ["Reopened", "The complainant reported that the issue persists after resolution."],
];

export default function HelpPage() {
  return (
    <>
      <PageIntro
        eyebrow="Support"
        title="Help and support"
        description="Find guidance on using BaraAction, or contact your barangay office for direct assistance."
      />

      <PageBody>
        <div className="grid gap-4 md:grid-cols-3">
          {topics.map((topic) => (
            <Panel key={topic.title}>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent-50">
                <topic.icon
                  size={16}
                  className="text-accent-700"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold text-text-primary">
                {topic.title}
              </h2>
              <ul className="mt-3 space-y-2">
                {topic.items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span
                      className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--gray-300)]"
                      aria-hidden="true"
                    />
                    <span className="text-[13px] leading-relaxed text-text-secondary">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <section>
            <SectionHead
              eyebrow="Reference"
              title="Complaint status definitions"
              description="What each status means, in plain language."
            />
            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-[32%]">Status</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {statusDefinitions.map(([status, meaning]) => (
                    <tr key={status}>
                      <td className="font-medium">{status}</td>
                      <td className="text-text-secondary">{meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="lg:sticky lg:top-24 lg:self-start">
            <Panel>
              <h2 className="text-[15px] font-semibold text-text-primary">
                Contact the Municipal Office
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                For concerns that cannot be resolved at the barangay level,
                contact the DILG Municipal Office.
              </p>
              <ul className="mt-4 space-y-3 text-[13px]">
                {[
                  {
                    icon: MapPin,
                    content: (
                      <span className="text-text-secondary">
                        DILG Municipal Office, Municipal Hall, Poblacion,
                        Lidlidda, Ilocos Sur
                      </span>
                    ),
                  },
                  {
                    icon: Phone,
                    content: (
                      <a
                        href="tel:+63776330100"
                        className="tnum text-text-secondary hover:text-text-primary hover:underline"
                      >
                        (077) 633-0100
                      </a>
                    ),
                  },
                  {
                    icon: Mail,
                    content: (
                      <a
                        href="mailto:complaints@lidlidda.gov.ph"
                        className="break-all text-text-secondary hover:text-text-primary hover:underline"
                      >
                        complaints@lidlidda.gov.ph
                      </a>
                    ),
                  },
                  {
                    icon: Clock,
                    content: (
                      <span className="text-text-secondary">
                        Monday to Friday, 8:00 AM to 5:00 PM
                      </span>
                    ),
                  },
                ].map(({ icon: Icon, content }, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <Icon
                      size={15}
                      className="mt-0.5 shrink-0 text-text-faint"
                      aria-hidden="true"
                    />
                    {content}
                  </li>
                ))}
              </ul>
              <Link
                href="/track"
                className="mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-surface text-[13px] font-medium text-text-primary shadow-xs transition-colors hover:bg-[var(--gray-50)]"
              >
                Track a complaint
              </Link>
            </Panel>
          </section>
        </div>
      </PageBody>
    </>
  );
}
