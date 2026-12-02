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
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-semibold tracking-tight text-text-primary">
          Help and support
        </h1>
        <p className="mt-2 text-[14.5px] text-text-secondary">
          Find guidance on using BaraAction or contact your barangay office for
          direct assistance.
        </p>
      </div>

      <div className="mt-8 grid md:grid-cols-3 gap-5">
        {topics.map((topic) => (
          <div key={topic.title} className="bg-surface border border-border rounded-lg p-5">
            <topic.icon size={21} className="text-brand-blue" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="mt-3 text-[15px] font-semibold text-text-primary">{topic.title}</h2>
            <ul className="mt-3 space-y-2">
              {topic.items.map((item) => (
                <li key={item} className="text-[13px] text-text-secondary flex gap-2">
                  <span className="text-brand-gold mt-1.5 h-1 w-1 rounded-full bg-brand-gold shrink-0" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 grid lg:grid-cols-[1.2fr_1fr] gap-8">
        <section>
          <h2 className="text-[19px] font-semibold tracking-tight text-text-primary">
            Complaint status definitions
          </h2>
          <div className="mt-4 border border-border rounded-lg bg-surface overflow-hidden">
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

        <section className="bg-surface border border-border rounded-lg p-6 h-fit">
          <h2 className="text-[17px] font-semibold text-text-primary">
            Contact the Municipal Office
          </h2>
          <p className="mt-1.5 text-[13px] text-text-secondary">
            For concerns that cannot be resolved at the barangay level, contact
            the DILG Municipal Office.
          </p>
          <ul className="mt-5 space-y-3.5 text-[13px]">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span className="text-text-secondary">
                DILG Municipal Office, Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span className="text-text-secondary">(077) 633-0100</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span className="text-text-secondary">complaints@lidlidda.gov.ph</span>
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
            className="mt-6 inline-flex items-center justify-center h-10 px-4 text-[13.5px] font-medium text-white bg-primary rounded-md hover:bg-primary-hover transition-colors w-full"
          >
            Track a complaint
          </Link>
        </section>
      </div>
    </div>
  );
}