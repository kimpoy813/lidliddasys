import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, LifeBuoy, FileQuestion, BookOpen } from "lucide-react";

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
    <div className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Support</p>
        <h1 className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.018em] text-brand-navy">
          Help and support
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-text-secondary">
          Find guidance on using BaraAction or contact your barangay office for
          direct assistance.
        </p>
      </div>

      <div className="mt-8 grid border-t-2 border-brand-navy md:grid-cols-3 md:gap-0">
        {topics.map((topic, i) => (
          <div
            key={topic.title}
            className={`border-b border-border py-6 md:px-6 ${
              i === 0 ? "md:pl-0" : "md:border-l md:border-l-border"
            } ${i === topics.length - 1 ? "md:pr-0" : ""}`}
          >
            <topic.icon size={24} className="text-brand-navy" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="mt-3 font-heading text-[20px] font-semibold text-brand-navy">
              {topic.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {topic.items.map((item) => (
                <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed text-text-secondary">
                  <span className="mt-2.5 h-1 w-1 shrink-0 bg-brand-gold" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 grid lg:grid-cols-[1.2fr_1fr] gap-8">
        <section>
          <h2 className="font-heading text-[26px] font-semibold tracking-tight text-brand-navy">
            Complaint status definitions
          </h2>
          <div className="mt-4 overflow-hidden border-2 border-brand-navy bg-surface">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Meaning</th>
                </tr>
              </thead>
              <tbody>
                {statusDefinitions.map(([status, meaning]) => (
                  <tr key={status}>
                    <td className="font-medium whitespace-nowrap">{status}</td>
                    <td className="text-text-secondary">{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="h-fit border-t-4 border-brand-gold bg-surface-muted p-6">
          <h2 className="font-heading text-[20px] font-semibold text-brand-navy">
            Contact the Municipal Office
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
            For concerns that cannot be resolved at the barangay level, contact
            the DILG Municipal Office.
          </p>
          <ul className="mt-5 space-y-4 text-[15px]">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span className="text-text-secondary">
                DILG Municipal Office, Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <a href="tel:+63776330100" className="tnum text-text-secondary underline underline-offset-4 hover:text-brand-navy">
                (077) 633-0100
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <a href="mailto:complaints@lidlidda.gov.ph" className="break-all text-text-secondary underline underline-offset-4 hover:text-brand-navy">
                complaints@lidlidda.gov.ph
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span className="text-text-secondary">
                Monday to Friday, 8:00 AM – 5:00 PM
              </span>
            </li>
          </ul>
          <Link
            href="/track"
            className="mt-6 inline-flex h-11 w-full items-center justify-center bg-primary px-4 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Track a complaint
          </Link>
        </section>
      </div>
    </div>
  );
}