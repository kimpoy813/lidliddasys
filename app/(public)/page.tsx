import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DemoNotice } from "@/components/ui/demo-notice";
import { ServiceDirectory } from "@/components/public/service-directory";
import { complaints } from "@/lib/data";

const process = [
  {
    number: "01",
    title: "Submit",
    description:
      "File online through the resident portal, or record your complaint in person at the barangay hall.",
  },
  {
    number: "02",
    title: "Validate",
    description:
      "The Barangay Administrator reviews the details and confirms the complaint category.",
  },
  {
    number: "03",
    title: "Assign and act",
    description:
      "The complaint is assigned to personnel. Every action is written into the complaint timeline.",
  },
  {
    number: "04",
    title: "Resolve and confirm",
    description:
      "The complainant is notified of status changes and can confirm or contest the resolution.",
  },
];

const faqs = [
  {
    q: "Who may file a complaint through BaraAction?",
    a: "Residents of participating barangays in the Municipality of Lidlidda may file complaints online or through walk-in assistance at their barangay hall. Complaints may also be filed anonymously, although providing contact details helps the barangay provide updates.",
  },
  {
    q: "What information is needed to file a complaint?",
    a: "You will be asked to describe the complaint, identify the category, provide the date and location of the incident, and upload supporting evidence if available. Personal contact information is collected only to facilitate communication regarding your complaint.",
  },
  {
    q: "How long does it take to resolve a complaint?",
    a: "Resolution time depends on the nature and complexity of the complaint. BaraAction records all actions and status changes so you can monitor progress. For urgent concerns involving public safety, please also contact your barangay office directly.",
  },
  {
    q: "Is my personal information kept confidential?",
    a: "Personal information is used only for complaint processing and is accessible only to authorized personnel handling your complaint, in accordance with the Data Privacy Act of 2012.",
  },
];

export default function HomePage() {
  const activeBarangays = 12;
  const filedRecords = complaints.length;

  return (
    <>
      {/* Masthead statement. A municipal notice leads with the statement and
          one action, not a split layout with an aside card. */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1180px] px-5 py-12 sm:px-8 lg:py-16">
          <p className="section-mark">Official complaint service</p>
          <h1 className="mt-5 max-w-[19ch] text-[40px] font-semibold leading-[1.04] tracking-[-0.02em] text-brand-navy sm:text-[54px] lg:text-[60px]">
            Report a concern in your barangay.
          </h1>
          <div className="mt-6 grid gap-x-14 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
            <p className="max-w-[58ch] text-[17px] leading-[1.65] text-text-secondary">
              File a complaint with the Municipality of Lidlidda and follow it
              through to resolution. Every complaint receives a tracking number,
              and every action taken on it is recorded.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:justify-end">
              <Link
                href="/sign-in"
                className="inline-flex h-11 items-center justify-center bg-primary px-6 text-[15px] font-medium text-white transition-colors hover:bg-primary-hover"
              >
                File a complaint
              </Link>
              <Link
                href="/track"
                className="inline-flex h-11 items-center justify-center border border-border-strong px-6 text-[15px] font-medium text-text-primary transition-colors hover:bg-surface-muted"
              >
                Track a complaint
              </Link>
            </div>
          </div>

          {/* Facts as a ruled ledger, not as stat tiles */}
          <dl className="mt-11 grid gap-y-5 border-t border-border pt-6 sm:grid-cols-3 sm:gap-x-10">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                Participating barangays
              </dt>
              <dd className="mt-1 font-heading text-[26px] font-semibold leading-none text-brand-navy">
                <span className="tnum">{activeBarangays}</span>
              </dd>
            </div>
            <div className="sm:border-l sm:border-border sm:pl-10">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                Complaint channels
              </dt>
              <dd className="mt-1.5 text-[15px] font-medium text-brand-navy">
                Online and walk-in
              </dd>
            </div>
            <div className="sm:border-l sm:border-border sm:pl-10">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                Demonstration records
              </dt>
              <dd className="mt-1.5 text-[15px] font-medium text-brand-navy">
                <span className="tnum">{filedRecords}</span> sample complaints
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-[1180px] px-5 pt-6 sm:px-8">
        <DemoNotice />
      </div>

      {/* Service directory */}
      <section
        id="services"
        aria-labelledby="services-heading"
        className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-[290px_1fr] lg:gap-16">
          <div>
            <h2
              id="services-heading"
              className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-brand-navy"
            >
              Services
            </h2>
            <p className="mt-2.5 border-t border-border pt-3 text-[14px] leading-relaxed text-text-secondary">
              Start with the service you need. Each one opens the correct form or
              guidance page. Walk-in assistance is available at every barangay
              hall.
            </p>
            <p className="mt-5 text-[13px] leading-relaxed text-text-secondary">
              Not sure where to start? Call the Municipal Hall at{" "}
              <a
                href="tel:+63776330100"
                className="tnum font-medium text-brand-navy underline decoration-1 underline-offset-2"
              >
                (077) 633-0100
              </a>
              , Monday to Friday.
            </p>
          </div>
          <ServiceDirectory />
        </div>
      </section>

      {/* Process — a numbered procedure, printed plain */}
      <section
        aria-labelledby="process-heading"
        className="border-y border-border bg-surface"
      >
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8">
          <div className="grid gap-8 lg:grid-cols-[290px_1fr] lg:gap-16">
            <div>
              <h2
                id="process-heading"
                className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-brand-navy"
              >
                How a complaint is handled
              </h2>
              <p className="mt-2.5 border-t border-border pt-3 text-[14px] leading-relaxed text-text-secondary">
                Online and walk-in complaints enter the same record. Nothing is
                deleted, so the history stays auditable.
              </p>
            </div>

            <ol className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {process.map((step) => (
                <li key={step.number} className="border-t-2 border-brand-navy pt-3">
                  <span className="tnum text-[12.5px] font-semibold tracking-[0.05em] text-text-muted">
                    {step.number}
                  </span>
                  <h3 className="mt-1 text-[18px] font-semibold leading-snug text-brand-navy">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-2 border-t border-border pt-5">
            <Link
              href="/how-to-file"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-brand-blue underline decoration-1 underline-offset-2 hover:decoration-2"
            >
              Read the full filing procedure
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              href="/track"
              className="text-[14px] text-text-secondary underline decoration-1 underline-offset-2 hover:text-brand-navy"
            >
              Track an existing complaint
            </Link>
          </div>
        </div>
      </section>

      {/* Responsibilities and channels */}
      <section
        aria-labelledby="accountability-heading"
        className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div>
            <h2
              id="accountability-heading"
              className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-brand-navy"
            >
              Who handles your complaint
            </h2>
            <div className="prose-civic mt-3 border-t border-border pt-4">
              <p>
                BaraAction is used by the DILG Municipal Office, the barangay
                administrators of participating barangays, and residents of
                Lidlidda. Each role has a defined scope of access and action.
              </p>
              <p>
                The system records who filed a complaint, who reviewed it, which
                personnel acted, and when each status changed. Personal
                information is limited to what is needed to process the complaint
                and is handled under the Data Privacy Act of 2012.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-7 gap-y-2">
              <Link
                href="/about"
                className="text-[14px] font-medium text-brand-blue underline decoration-1 underline-offset-2 hover:decoration-2"
              >
                About the system
              </Link>
              <Link
                href="/privacy"
                className="text-[14px] font-medium text-brand-blue underline decoration-1 underline-offset-2 hover:decoration-2"
              >
                Privacy notice
              </Link>
            </div>
          </div>

          <div className="border-t-2 border-brand-navy">
            <h3 className="border-b border-border py-3 text-[11px] font-bold uppercase tracking-[0.09em] text-text-secondary">
              Filing channels
            </h3>
            <div className="border-b border-border py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h4 className="text-[15px] font-semibold text-brand-navy">
                  Online through the resident portal
                </h4>
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-success">
                  Available
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                Register a resident account to file, attach evidence, and receive
                status updates.
              </p>
              <Link
                href="/register"
                className="mt-2 inline-block text-[13px] font-medium text-brand-blue underline decoration-1 underline-offset-2"
              >
                Create a resident account
              </Link>
            </div>
            <div className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h4 className="text-[15px] font-semibold text-brand-navy">
                  Walk-in at the barangay hall
                </h4>
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-text-muted">
                  Office hours
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                A Barangay Administrator records the complaint and issues a
                printed acknowledgment with your tracking number.
              </p>
              <Link
                href="/how-to-file#walk-in"
                className="mt-2 inline-block text-[13px] font-medium text-brand-blue underline decoration-1 underline-offset-2"
              >
                Walk-in requirements
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Questions and contact */}
      <section
        aria-labelledby="faq-heading"
        className="border-t border-border bg-surface"
      >
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_300px] lg:gap-16">
          <div>
            <h2
              id="faq-heading"
              className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-brand-navy"
            >
              Common questions
            </h2>
            <div className="mt-3 border-t border-border">
              {faqs.map((faq, i) => (
                <details
                  key={faq.q}
                  className="group border-b border-border"
                  open={i === 0}
                >
                  <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-5 py-3.5 text-[15px] font-medium text-brand-navy">
                    {faq.q}
                    <span
                      className="mt-0.5 shrink-0 text-[18px] font-normal leading-none text-text-muted transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-[68ch] pb-4 pr-8 text-[14px] leading-[1.7] text-text-secondary">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            <Link
              href="/help"
              className="mt-4 inline-block text-[14px] font-medium text-brand-blue underline decoration-1 underline-offset-2"
            >
              All help topics
            </Link>
          </div>

          <aside className="lg:border-l lg:border-border lg:pl-10">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-text-secondary">
              Contact
            </h2>
            <p className="mt-2.5 text-[13px] leading-relaxed text-text-secondary">
              For help filing or tracking a complaint, contact the Municipal Hall
              or visit your barangay office.
            </p>
            <address className="mt-4 space-y-2.5 text-[13px] not-italic leading-relaxed text-text-secondary">
              <p>
                Municipal Hall, Poblacion
                <br />
                Lidlidda, Ilocos Sur
              </p>
              <p>
                <a
                  href="tel:+63776330100"
                  className="tnum underline decoration-1 underline-offset-2 hover:text-brand-navy"
                >
                  (077) 633-0100
                </a>
              </p>
              <p>
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="break-all underline decoration-1 underline-offset-2 hover:text-brand-navy"
                >
                  complaints@lidlidda.gov.ph
                </a>
              </p>
              <p className="text-text-muted">
                Monday to Friday, 8:00 AM to 5:00 PM
              </p>
            </address>
          </aside>
        </div>
      </section>

    </>
  );
}
