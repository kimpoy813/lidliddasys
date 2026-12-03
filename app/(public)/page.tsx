import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail } from "lucide-react";
import { DemoNotice } from "@/components/ui/demo-notice";
import { ServiceDirectory } from "@/components/public/service-directory";
import { MunicipalSeal } from "@/components/brand/seal";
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
      {/* Hero: utilitarian civic banner */}
      <section className="border-b-2 border-brand-navy bg-surface">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="grid gap-10 py-12 lg:grid-cols-[1fr_380px] lg:gap-16 lg:py-16">
            <div>
              <p className="eyebrow">
                Municipality of Lidlidda
                <span className="mx-2 text-border" aria-hidden="true">
                  /
                </span>
                Ilocos Sur
              </p>
              <h1 className="mt-4 max-w-[16ch] font-heading text-[38px] font-bold leading-[1.06] tracking-tight text-brand-navy sm:text-[48px] lg:text-[56px]">
                Report a community concern. Follow it through.
              </h1>
              <p className="mt-5 max-w-[620px] text-[17px] leading-relaxed text-text-secondary">
                BaraAction is the official complaint handling system of the
                Municipality of Lidlidda. File a complaint, receive a tracking
                number, and see every action taken until the concern is resolved.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/sign-in"
                  className="inline-flex h-12 items-center justify-center gap-2 bg-primary px-6 text-[16px] font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                  File a complaint
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex h-12 items-center justify-center border-2 border-brand-navy px-6 text-[16px] font-semibold text-brand-navy transition-colors hover:bg-surface-muted"
                >
                  Track a complaint
                </Link>
              </div>

              <dl className="mt-10 grid max-w-[620px] grid-cols-2 border-t border-border pt-5 sm:grid-cols-3">
                <div className="pr-4">
                  <dt className="text-[13px] text-text-muted">Participating barangays</dt>
                  <dd className="mt-0.5 font-heading text-[26px] font-bold text-brand-navy">
                    {activeBarangays}
                  </dd>
                </div>
                <div className="border-l border-border px-4">
                  <dt className="text-[13px] text-text-muted">Complaint channels</dt>
                  <dd className="mt-0.5 font-heading text-[18px] font-bold leading-snug text-brand-navy">
                    Online and walk-in
                  </dd>
                </div>
                <div className="col-span-2 mt-4 border-t border-border pt-4 sm:col-span-1 sm:mt-0 sm:border-l sm:border-t-0 sm:pl-4 sm:pr-0">
                  <dt className="text-[13px] text-text-muted">Demonstration records</dt>
                  <dd className="mt-0.5 font-heading text-[18px] font-bold leading-snug text-brand-navy">
                    {filedRecords} sample complaints
                  </dd>
                </div>
              </dl>
            </div>

            {/* Notice panel: institutional context, not stock photography */}
            <aside className="border-t-4 border-brand-gold bg-surface-muted px-6 py-6 lg:self-start">
              <div className="flex items-center gap-3">
                <MunicipalSeal size={46} />
                <div>
                  <p className="font-heading text-[15px] font-bold text-brand-navy">
                    Office of the Municipal Mayor
                  </p>
                  <p className="text-[13px] text-text-secondary">
                    DILG Municipal Office
                  </p>
                </div>
              </div>
              <hr className="my-5 border-border" />
              <h2 className="font-heading text-[17px] font-bold text-brand-navy">
                Before you file
              </h2>
              <ul className="mt-3 space-y-3">
                {[
                  "Know the barangay and the date the incident happened.",
                  "Describe the concern plainly and attach photos if you have them.",
                  "For emergencies, contact your barangay office or emergency services directly.",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[15px] leading-relaxed text-text-secondary"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand-gold"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <hr className="my-5 border-border" />
              <p className="text-[14px] leading-relaxed text-text-secondary">
                Walk-in complaints are recorded by the Barangay Administrator
                during office hours, Monday to Friday, 8:00 AM to 5:00 PM.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6">
        <DemoNotice />
      </div>

      {/* Service directory */}
      <section
        id="services"
        aria-labelledby="services-heading"
        className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6"
      >
        <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-16">
          <div>
            <h2
              id="services-heading"
              className="font-heading text-[32px] font-bold leading-tight tracking-tight text-brand-navy"
            >
              Municipal services
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-text-secondary">
              Start with the service you need. Each service opens the correct
              form or guidance page, and walk-in assistance remains available at
              every barangay hall.
            </p>
            <div className="mt-6 border-l-4 border-brand-gold pl-4">
              <p className="text-[14px] leading-relaxed text-text-secondary">
                Not sure where to start? Call the Municipal Hall at{" "}
                <a
                  href="tel:+63776330100"
                  className="tnum font-semibold text-brand-navy underline underline-offset-4"
                >
                  (077) 633-0100
                </a>
                .
              </p>
            </div>
          </div>
          <ServiceDirectory />
        </div>
      </section>

      {/* Process */}
      <section
        aria-labelledby="process-heading"
        className="border-y-2 border-brand-navy bg-brand-navy text-white"
      >
        <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-brand-gold">
              The complaint process
            </p>
            <h2
              id="process-heading"
              className="mt-2 font-heading text-[32px] font-bold leading-tight tracking-tight"
            >
              One record from filing to resolution.
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-white/75">
              Online and walk-in complaints enter the same record. Nothing is
              removed, so the history stays auditable.
            </p>
          </div>

          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {process.map((step, index) => (
              <li
                key={step.number}
                className={`lg:px-6 ${
                  index === 0 ? "lg:pl-0" : "lg:border-l lg:border-white/20"
                } ${index === process.length - 1 ? "lg:pr-0" : ""}`}
              >
                <span className="font-heading text-[15px] font-bold text-brand-gold">
                  {step.number}
                </span>
                <h3 className="mt-2 font-heading text-[20px] font-bold leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/75">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/20 pt-6">
            <Link
              href="/how-to-file"
              className="inline-flex items-center gap-2 text-[15px] font-semibold text-white underline decoration-brand-gold decoration-2 underline-offset-[6px] hover:text-brand-gold"
            >
              Read the full filing procedure
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link
              href="/track"
              className="text-[15px] text-white/75 underline underline-offset-4 hover:text-white"
            >
              Track an existing complaint
            </Link>
          </div>
        </div>
      </section>

      {/* Accountability split */}
      <section
        aria-labelledby="accountability-heading"
        className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6"
      >
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow">Accountability</p>
            <h2
              id="accountability-heading"
              className="mt-2 font-heading text-[32px] font-bold leading-tight tracking-tight text-brand-navy"
            >
              Designed for residents, reviewed by the municipality.
            </h2>
            <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-text-secondary">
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
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4 hover:text-primary-hover"
              >
                About the system
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                href="/privacy"
                className="text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4 hover:text-primary-hover"
              >
                Privacy notice
              </Link>
            </div>
          </div>

          <div className="border-t-2 border-brand-navy bg-surface">
            <h3 className="border-b border-border px-5 py-4 font-heading text-[18px] font-bold text-brand-navy">
              Filing channels
            </h3>
            <div className="border-b border-border px-5 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-heading text-[16px] font-bold text-brand-navy">
                  Online through the resident portal
                </h4>
                <span className="text-[13px] font-semibold uppercase tracking-wide text-brand-green">
                  Available
                </span>
              </div>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text-secondary">
                Register a resident account to file, attach evidence, and receive
                status updates.
              </p>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline underline-offset-4"
              >
                Create a resident account
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="px-5 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-heading text-[16px] font-bold text-brand-navy">
                  Walk-in at the barangay hall
                </h4>
                <span className="text-[13px] font-semibold uppercase tracking-wide text-text-secondary">
                  Office hours
                </span>
              </div>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text-secondary">
                A Barangay Administrator records the complaint and issues a
                printed acknowledgment with your tracking number.
              </p>
              <Link
                href="/how-to-file#walk-in"
                className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline underline-offset-4"
              >
                Walk-in requirements
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + contact */}
      <section
        aria-labelledby="faq-heading"
        className="border-t border-border bg-surface"
      >
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <p className="eyebrow">Questions</p>
            <h2
              id="faq-heading"
              className="mt-2 font-heading text-[32px] font-bold leading-tight tracking-tight text-brand-navy"
            >
              Frequently asked questions
            </h2>
            <div className="mt-6 border-t-2 border-brand-navy">
              {faqs.map((faq, i) => (
                <details key={faq.q} className="group border-b border-border" open={i === 0}>
                  <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-4 py-4 font-heading text-[17px] font-bold text-brand-navy">
                    {faq.q}
                    <span
                      className="mt-0.5 shrink-0 font-heading text-[22px] font-normal leading-none text-text-muted transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-4 pr-8 text-[15.5px] leading-relaxed text-text-secondary">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            <Link
              href="/help"
              className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4"
            >
              All help topics
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <aside className="border-t-4 border-brand-gold bg-surface-muted p-6 lg:self-start">
            <h2 className="font-heading text-[20px] font-bold text-brand-navy">
              Contact and assistance
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
              For help filing or tracking a complaint, contact the Municipal Hall
              or visit your barangay office.
            </p>
            <address className="mt-5 space-y-4 text-[15px] not-italic">
              <p className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brand-blue" aria-hidden="true" />
                <span className="text-text-secondary">
                  Municipal Hall, Poblacion
                  <br />
                  Lidlidda, Ilocos Sur
                </span>
              </p>
              <p className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 shrink-0 text-brand-blue" aria-hidden="true" />
                <a
                  href="tel:+63776330100"
                  className="tnum text-text-secondary underline underline-offset-4 hover:text-brand-navy"
                >
                  (077) 633-0100
                </a>
              </p>
              <p className="flex items-start gap-3">
                <Mail size={18} className="mt-0.5 shrink-0 text-brand-blue" aria-hidden="true" />
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="break-all text-text-secondary underline underline-offset-4 hover:text-brand-navy"
                >
                  complaints@lidlidda.gov.ph
                </a>
              </p>
            </address>
            <hr className="my-5 border-border" />
            <p className="text-[14px] leading-relaxed text-text-secondary">
              Monday to Friday, 8:00 AM to 5:00 PM, except public holidays.
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
