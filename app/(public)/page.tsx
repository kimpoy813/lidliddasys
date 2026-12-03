import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail } from "lucide-react";
import { DemoNotice } from "@/components/ui/demo-notice";
import { ServiceDirectory } from "@/components/public/service-directory";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaints } from "@/lib/repository";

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

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);
  const activeBarangays = barangays.filter((b) => b.active).length;
  const filedRecords = complaints.length;

  return (
    <>
      {/* Hero: asymmetric statement + a live preview of the workspace */}
      <section className="relative overflow-hidden border-b border-border bg-surface">
        {/* A single soft wash from the accent, not a decorative gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(70%_100%_at_50%_0%,var(--accent-50)_0%,transparent_70%)]"
        />
        <div className="relative mx-auto max-w-[1200px] px-5 pb-14 pt-14 sm:px-8 lg:pb-20 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="section-mark justify-center">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success-600)]" aria-hidden="true" />
              Official complaint service · Lidlidda, Ilocos Sur
            </p>
            <h1 className="mt-5 text-[40px] font-semibold leading-[1.03] tracking-[-0.032em] text-text-primary sm:text-[52px] lg:text-[60px]">
              Report a concern.
              <br />
              <span className="text-[var(--gray-400)]">Watch it get fixed.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[52ch] text-[16px] leading-[1.65] text-text-secondary">
              File a complaint with the Municipality of Lidlidda, receive a
              tracking number, and follow every action taken until it is
              resolved.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link
                href="/sign-in"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-[14px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover sm:w-auto"
              >
                File a complaint
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/track"
                className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border-strong bg-surface px-5 text-[14px] font-medium text-text-primary shadow-xs transition-colors hover:bg-[var(--gray-50)] sm:w-auto"
              >
                Track a complaint
              </Link>
            </div>

            <dl className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[12.5px] text-text-muted">
              <div className="flex items-center gap-2">
                <dt className="order-2">barangays served</dt>
                <dd className="tnum order-1 font-semibold text-text-primary">
                  {activeBarangays}
                </dd>
              </div>
              <span className="hidden h-3 w-px bg-border-strong sm:block" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <dt className="order-2">channels</dt>
                <dd className="order-1 font-semibold text-text-primary">
                  Online and walk-in
                </dd>
              </div>
              <span className="hidden h-3 w-px bg-border-strong sm:block" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <dt className="order-2">sample records</dt>
                <dd className="tnum order-1 font-semibold text-text-primary">
                  {filedRecords}
                </dd>
              </div>
            </dl>
          </div>

          {/* A restrained product preview: shows the actual record surface */}
          <div className="mx-auto mt-12 max-w-4xl">
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
              <div className="flex items-center gap-2 border-b border-border bg-[var(--gray-50)] px-4 py-2.5">
                <span className="h-2 w-2 rounded-full bg-[var(--gray-300)]" aria-hidden="true" />
                <span className="h-2 w-2 rounded-full bg-[var(--gray-300)]" aria-hidden="true" />
                <span className="h-2 w-2 rounded-full bg-[var(--gray-300)]" aria-hidden="true" />
                <span className="ml-3 text-[11px] font-medium text-text-muted">
                  Complaint record · BA-2026-0001
                </span>
                <StatusBadge status="In Progress" />
              </div>
              <div className="grid divide-y divide-border sm:grid-cols-[1fr_180px] sm:divide-x sm:divide-y-0">
                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Reported concern
                  </p>
                  <p className="mt-1.5 font-heading text-[16px] font-semibold leading-snug tracking-[-0.015em] text-text-primary">
                    Clogged drainage canal along Poblacion National Road
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                    Assigned to Engr. Danilo P. Ranchez · Barangay Poblacion ·
                    Filed 2 March 2026
                  </p>
                  <div className="mt-4 flex items-center gap-1.5">
                    {["Received", "Reviewed", "Assigned", "In progress", "Resolved"].map(
                      (stage, i) => (
                        <div key={stage} className="flex flex-1 flex-col gap-1.5">
                          <span
                            className={`h-1 rounded-full ${
                              i <= 3 ? "bg-accent-500" : "bg-[var(--gray-200)]"
                            }`}
                          />
                          <span
                            className={`text-[10.5px] leading-tight ${
                              i <= 3 ? "font-medium text-text-secondary" : "text-text-faint"
                            } ${i === 3 ? "" : "hidden sm:block"}`}
                          >
                            {stage}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-3 bg-[var(--gray-50)] p-5">
                  <div>
                    <p className="tnum text-[22px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
                      4
                    </p>
                    <p className="mt-1 text-[11px] text-text-muted">Status updates</p>
                  </div>
                  <div>
                    <p className="text-[13px] font-medium leading-none text-text-primary">
                      2 days
                    </p>
                    <p className="mt-1 text-[11px] text-text-muted">Since last action</p>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-text-faint">
              Illustration only. Live records are visible after signing in.
            </p>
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
        className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20"
      >
        <div className="grid gap-10 lg:grid-cols-[320px_1fr] lg:gap-16">
          <div>
            <p className="section-mark">Services</p>
            <h2
              id="services-heading"
              className="mt-2.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary"
            >
              Start with what you need
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              Each service opens the correct form or guidance page. Walk-in
              assistance is available at every barangay hall.
            </p>
            <div className="mt-6 rounded-lg border border-border bg-surface p-4 shadow-xs">
              <p className="text-[12.5px] font-medium text-text-muted">Need help?</p>
              <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                Call the Municipal Hall
              </p>
              <a
                href="tel:+63776330100"
                className="tnum mt-1 inline-block text-[14px] font-semibold text-brand-blue hover:underline"
              >
                (077) 633-0100
              </a>
              <p className="mt-1 text-[12.5px] text-text-faint">
                Monday to Friday, 8:00 AM to 5:00 PM
              </p>
            </div>
          </div>
          <ServiceDirectory />
        </div>
      </section>

      {/* Process */}
      <section
        aria-labelledby="process-heading"
        className="border-y border-border bg-surface"
      >
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="section-mark">How it works</p>
            <h2
              id="process-heading"
              className="mt-2.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary"
            >
              One record from filing to resolution
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              Online and walk-in complaints enter the same record. Nothing is
              removed, so the history stays auditable.
            </p>
          </div>

          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {process.map((step, index) => (
              <li
                key={step.number}
                className="relative rounded-lg border border-border bg-surface p-5 shadow-xs"
              >
                <span className="tnum inline-flex h-7 w-7 items-center justify-center rounded-md bg-accent-50 text-[12.5px] font-semibold text-accent-700">
                  {step.number}
                </span>
                <h3 className="mt-3 text-[15px] font-semibold leading-snug text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
                  {step.description}
                </p>
                {index < process.length - 1 && (
                  <span
                    className="absolute -right-2.5 top-1/2 hidden h-px w-4 bg-border-strong lg:block"
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href="/how-to-file"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
            >
              Read the full filing procedure
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              href="/track"
              className="text-[13px] text-text-secondary transition-colors hover:text-text-primary"
            >
              Track an existing complaint
            </Link>
          </div>
        </div>
      </section>

      {/* Accountability */}
      <section
        aria-labelledby="accountability-heading"
        className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20"
      >
        <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div>
            <p className="section-mark">Accountability</p>
            <h2
              id="accountability-heading"
              className="mt-2.5 max-w-[24ch] text-[30px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary"
            >
              Built for residents, reviewed by the municipality
            </h2>
            <div className="prose-civic mt-4">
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
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              <Link
                href="/about"
                className="text-[13px] font-medium text-brand-blue hover:underline"
              >
                About the system
              </Link>
              <Link
                href="/privacy"
                className="text-[13px] font-medium text-brand-blue hover:underline"
              >
                Privacy notice
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-text-primary">
                  Online through the resident portal
                </h3>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--success-200)] bg-success-50 px-1.5 py-0.5 text-[11px] font-medium text-[var(--success-700)]">
                  <span className="h-1 w-1 rounded-full bg-[var(--success-600)]" aria-hidden="true" />
                  Available
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
                Register a resident account to file, attach evidence, and receive
                status updates.
              </p>
              <Link
                href="/register"
                className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
              >
                Create an account
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-text-primary">
                  Walk-in at the barangay hall
                </h3>
                <span className="shrink-0 rounded-md border border-border bg-[var(--gray-100)] px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                  Office hours
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
                A Barangay Administrator records the complaint and issues a
                printed acknowledgment with your tracking number.
              </p>
              <Link
                href="/how-to-file#walk-in"
                className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
              >
                Walk-in requirements
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Questions */}
      <section
        aria-labelledby="faq-heading"
        className="border-t border-border bg-surface"
      >
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_300px] lg:gap-16">
          <div>
            <p className="section-mark">Questions</p>
            <h2
              id="faq-heading"
              className="mt-2.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary"
            >
              Frequently asked
            </h2>
            <div className="mt-6 overflow-hidden rounded-lg border border-border">
              {faqs.map((faq, i) => (
                <details
                  key={faq.q}
                  className="group border-b border-border last:border-b-0 open:bg-[var(--gray-50)]"
                  open={i === 0}
                >
                  <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-5 px-4 py-3.5 text-[14px] font-medium text-text-primary">
                    {faq.q}
                    <span
                      className="mt-0.5 shrink-0 text-[16px] font-normal leading-none text-text-muted transition-transform duration-150 group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-[70ch] px-4 pb-4 text-[13px] leading-[1.7] text-text-secondary">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            <Link
              href="/help"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
            >
              All help topics
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <aside>
            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Contact
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
                For help filing or tracking a complaint, contact the Municipal
                Hall or visit your barangay office.
              </p>
              <address className="mt-4 space-y-3 text-[13px] not-italic leading-relaxed">
                <p className="flex items-start gap-2.5">
                  <MapPin
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  <span className="text-text-secondary">
                    Municipal Hall, Poblacion
                    <br />
                    Lidlidda, Ilocos Sur
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Phone
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  <a
                    href="tel:+63776330100"
                    className="tnum text-text-secondary hover:text-text-primary hover:underline"
                  >
                    (077) 633-0100
                  </a>
                </p>
                <p className="flex items-start gap-2.5">
                  <Mail
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  <a
                    href="mailto:complaints@lidlidda.gov.ph"
                    className="break-all text-text-secondary hover:text-text-primary hover:underline"
                  >
                    complaints@lidlidda.gov.ph
                  </a>
                </p>
              </address>
              <p className="mt-3 border-t border-border pt-3 text-[12.5px] text-text-faint">
                Monday to Friday, 8:00 AM to 5:00 PM
              </p>
            </div>
          </aside>
        </div>
      </section>

    </>
  );
}
