import type { Metadata } from "next";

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
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-semibold tracking-tight text-text-primary">
          Privacy notice
        </h1>
        <p className="mt-2 text-[14.5px] text-text-secondary">
          BaraAction | Community Complaint Handling System, Municipality of
          Lidlidda, Ilocos Sur
        </p>
        <p className="mt-4 text-[14px] leading-relaxed text-text-secondary">
          This notice explains how personal information is collected, used, and
          protected when you use BaraAction. It is issued in accordance with the
          Data Privacy Act of 2012 and its implementing rules and regulations.
        </p>

        <div className="mt-8 space-y-7">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[16px] font-semibold text-text-primary">
                {section.title}
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-text-secondary">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-10 pt-5 border-t border-border text-[12.5px] text-text-muted">
          Last updated: March 2026
        </p>
      </div>
    </div>
  );
}