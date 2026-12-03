import type { Metadata } from "next";
import { PageIntro, PageBody } from "@/components/ui/page";

export const metadata: Metadata = {
  title: "Privacy Notice | BaraAction",
};

const sections = [
  {
    title: "1. Information we collect",
    body: "When you file a complaint through BaraAction, we collect the information you provide, including your name, contact number, address, complaint details, incident information, and supporting evidence. If you file anonymously, personal contact details are not required, but the complaint details and incident information are still recorded.",
  },
  {
    title: "2. Purpose of collection",
    body: "Personal information is collected solely for the purpose of receiving, validating, assigning, processing, and resolving community complaints, and for communicating status updates to complainants. Information is not used for purposes unrelated to complaint handling.",
  },
  {
    title: "3. Access and disclosure",
    body: "Complaint information is accessible only to authorized personnel involved in handling the complaint: the Barangay Administrator of the concerned barangay, assigned personnel, and the DILG Municipal Office for oversight purposes. Barangay-specific access controls limit records to the concerned barangay.",
  },
  {
    title: "4. Data retention",
    body: "Complaint records are retained in accordance with applicable government records management policies. Records may be retained for documentation, reporting, and audit purposes after a complaint is resolved or closed.",
  },
  {
    title: "5. Your rights",
    body: "Under the Data Privacy Act of 2012, you have the right to be informed, to access your personal data, to correct inaccurate information, and to request deletion or blocking of data under appropriate circumstances. Requests may be directed to the Municipal Office through the contact details provided on this website.",
  },
  {
    title: "6. Security measures",
    body: "BaraAction implements role-based access control, authenticated sessions, and audit trails of significant system actions. Access to complaint records is logged and monitored. Users are responsible for keeping their account credentials confidential.",
  },
  {
    title: "7. Contact",
    body: "For privacy-related concerns, contact the Municipal Office at complaints@lidlidda.gov.ph or visit the Municipal Hall, Poblacion, Lidlidda, Ilocos Sur, during office hours.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Legal"
        title="Privacy notice"
        description="How personal information is collected, used, and protected when you use BaraAction."
        aside={
          <p className="text-[12px] text-text-muted">Last updated March 2026</p>
        }
      />

      <PageBody>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              On this page
            </p>
            <ul className="mt-3 space-y-2 border-l border-border-tint pl-3">
              {sections.map((section) => (
                <li key={section.title}>
                  <a
                    href={`#${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="text-[12.5px] leading-snug text-text-secondary transition-colors hover:text-brand-blue"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
            <p className="on-tint-muted mt-6 border-t border-border-tint pt-4 text-[12px] leading-relaxed">
              Issued in accordance with the Data Privacy Act of 2012 and its
              implementing rules and regulations.
            </p>
          </aside>

          <div className="max-w-[70ch]">
            <div className="rounded-lg border border-border-tint bg-tint-50 px-5 py-4">
              <p className="text-[13.5px] leading-relaxed text-text-primary">
                This notice explains how personal information is collected, used,
                and protected when you use BaraAction.
              </p>
            </div>

            <div className="mt-8 divide-y divide-border border-t border-border">
              {sections.map((section) => (
                <section
                  key={section.title}
                  id={section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                  className="scroll-mt-24 py-5"
                >
                  <h2 className="text-[15px] font-semibold text-text-primary">
                    {section.title}
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-[1.72] text-text-secondary">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
