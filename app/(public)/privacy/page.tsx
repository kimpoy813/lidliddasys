import type { Metadata } from "next";
import { PageIntro, PageBody } from "@/components/ui/page";

export const metadata: Metadata = {
  title: "Privacy Notice | BaraAction",
};

const sections = [
  {
    title: "1. Information we collect",
    body: "When you file a complaint through BaraAction, we collect the information you provide, including your name, contact number, address, complaint details, and incident information. If you file anonymously, personal contact details are not required, but the complaint details and incident information are still recorded.",
  },
  {
    title: "2. Purpose of collection",
    body: "Personal information is collected solely for the purpose of receiving, validating, assigning, processing, and resolving community complaints, and for communicating status updates to complainants. Information is not used for purposes unrelated to complaint handling.",
  },
  {
    title: "3. Access and disclosure",
    body: "Complaint details are available to the linked resident and authorized staff, including the concerned barangay and municipal office. Anyone with a current private tracking number can see basic status information, so keep that number confidential.",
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
    body: "BaraAction uses authenticated sessions, role-based access controls, and audit records for certain changes. Keep account credentials and tracking numbers confidential. Uploaded files are not automatically virus-scanned.",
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
          <p className="text-[12.5px] text-text-muted">Last updated March 2026</p>
        }
      />

      <PageBody>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="section-mark">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              Contents
            </p>
            <ul className="mt-3 border-t border-border-tint">
              {sections.map((section) => (
                <li key={section.title}>
                  <a
                    href={`#${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="block border-b border-border-tint py-2 text-[12.5px] leading-snug text-text-secondary transition-colors hover:text-accent-700"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
            <p className="on-tint-muted mt-6 border-t border-border-tint pt-4 text-[12.5px] leading-relaxed">
              Issued in accordance with the Data Privacy Act of 2012 and its
              implementing rules and regulations.
            </p>
          </aside>

          <div className="max-w-[70ch]">
            <div className="border-l-2 border-l-[var(--gold-500)] bg-tint-25 px-4 py-3">
              <p className="text-[13px] leading-relaxed text-text-primary">
                This notice explains how personal information is collected, used,
                and protected when you use BaraAction. It forms part of the public
                record of the Municipal Government of Lidlidda.
              </p>
            </div>

            <div className="mt-7 divide-y divide-border-tint border-t border-border-strong">
              {sections.map((section) => (
                <section
                  key={section.title}
                  id={section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                  className="scroll-mt-28 py-4"
                >
                  <h2 className="text-[13.5px] font-semibold text-text-primary">
                    {section.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-[1.72] text-text-secondary">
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
