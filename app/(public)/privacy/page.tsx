import type { Metadata } from "next";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { PublicPageHero } from "@/components/public/public-page-hero";
import { PageBody } from "@/components/ui/page";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Privacy Notice | BaraAction",
};

const sections = [
  {
    title: "1. Information in complaint records",
    body: "A complaint record contains the information entered when it is filed, which may include a name, contact number, address, complaint description, incident details, and uploaded evidence. Anonymous filings do not require personal contact details. The fields depend on the filing and later case updates.",
  },
  {
    title: "2. How BaraAction is used",
    body: "BaraAction supports complaint intake and case management, including staff review, status updates, evidence, hearings, and recorded outcomes. This describes the software workflow; it is not a statement of the municipality’s complete purposes or legal basis for processing.",
  },
  {
    title: "3. Access and public tracking",
    body: "Full case details are available to the resident account linked to a complaint and to authorized staff within their role and barangay scope. Residents do not need to re-enter the tracking number to open account-linked complaints. Staff access requires an account and follows municipal or assigned-barangay scope. Public tracking is available without signing in: it returns the tracking number entered, barangay, current status, filing and update dates, and available status/date entries. It does not return contact details, complaint descriptions, evidence, staff names, or free-text case notes. Public tracking is enabled by default for new complaints; older records retain their existing setting. Supported older sequential numbers may be easier to guess than current randomly generated numbers, so keep yours private and contact the office if you have a concern.",
  },
  {
    title: "4. Retention and deletion",
    body: "BaraAction does not publish a retention period and does not automatically archive complaint records. A restricted municipal-admin workflow can delete only records that meet the system’s eligibility checks. Deletion removes the complaint and its case details and timeline from active records, writes a deletion audit entry, and does not automatically delete related notification rows; those notices lose their complaint link. Deployment backups, if configured, are handled separately. The applicable municipal records schedule and any retention or deletion policy must be confirmed with the Municipal Office.",
  },
  {
    title: "5. Questions or requests",
    body: "For questions or requests about personal information, contact the Municipal Office using the details below. This page does not specify a request process or response time; ask the office for its current procedure.",
  },
  {
    title: "6. Security measures",
    body: "BaraAction uses authenticated sessions and role-scoped access checks. Selected administrative actions are recorded in the audit log; optional tracking-number verification attempts are stored separately. The audit log is not a complete record of every action, and uploaded files are not automatically virus-scanned. Keep account credentials and tracking numbers private.",
  },
  {
    title: "7. Contact",
    body: "For privacy-related questions, contact the Municipal Office at complaints@lidlidda.gov.ph or visit the Municipal Hall, Poblacion, Lidlidda, Ilocos Sur, during office hours.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PublicPageHero
        titleId="privacy-heading"
        eyebrow="Privacy"
        artwork="privacy"
        title="Privacy notice"
        description="What BaraAction currently records and shows about complaints, and where to ask the Municipal Office about its privacy practices."
        actions={
          <>
            <ButtonLink href="#1-information-in-complaint-records" variant="primary" size="hero" className="civic-ledger-hero__action civic-ledger-hero__action--primary">
              <LocalizedText>Read the notice</LocalizedText>
              <ArrowDown size={15} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="#7-contact" variant="secondary" size="hero" className="civic-ledger-hero__action civic-ledger-hero__action--secondary">
              <LocalizedText>Contact the Municipal Office</LocalizedText>
              <ArrowRight size={15} aria-hidden="true" />
            </ButtonLink>
          </>
        }
        note={<LocalizedText>Last updated December 2026</LocalizedText>}
      />

      <PageBody>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[12px] font-medium text-text-muted"><LocalizedText>On this page</LocalizedText></p>
            <ul className="mt-3 space-y-2 border-l border-border-tint pl-3">
              {sections.map((section) => (
                <li key={section.title}>
                  <a
                    href={`#${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="text-[12.5px] leading-snug text-text-secondary transition-colors hover:text-brand-blue"
                  >
                    <LocalizedText>{section.title}</LocalizedText>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-border-tint pt-4 text-[12px] leading-relaxed text-text-muted">
              <LocalizedText>This page describes current application behavior. Contact the
              Municipal Office for the applicable records schedule and official
              privacy procedures.
            </LocalizedText></p>
          </aside>

          <div className="max-w-[70ch]">
            <div className="border-y border-border bg-surface px-5 py-4">
              <p className="text-[14px] leading-relaxed text-text-primary">
                <LocalizedText>Retention periods, legal basis, and privacy request procedures
                are municipal policy questions. They are not set by this
                application and should be confirmed with the Municipal Privacy
                Officer.
              </LocalizedText></p>
            </div>

            <div className="mt-8 divide-y divide-border border-t border-border">
              {sections.map((section) => (
                <section
                  key={section.title}
                  id={section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                  className="scroll-mt-28 py-5"
                >
                  <Heading as="h2" variant="panel">
                    <LocalizedText>{section.title}</LocalizedText>
                  </Heading>
                  <p className="mt-1.5 text-[14px] leading-[1.72] text-text-secondary">
                    <LocalizedText>{section.body}</LocalizedText>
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
