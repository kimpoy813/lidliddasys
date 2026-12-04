import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  FileCheck2,
  Search,
  Building2,
  ShieldCheck,
  Inbox,
} from "lucide-react";
import { StorageNotice } from "@/components/ui/storage-notice";
import { ServiceDirectory } from "@/components/public/service-directory";
import { PointList, IconRow } from "@/components/ui/page";
import { ProcessDiagram } from "@/components/graphics/process-diagram";
import { SealCrest } from "@/components/brand/seal";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getComplaints } from "@/lib/repository";

const points = [
  {
    icon: <FileCheck2 size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "A number you keep",
    body: "Every complaint is issued a tracking number the moment it is recorded.",
  },
  {
    icon: <Search size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "Every action logged",
    body: "Status changes record who made them and when, and nothing is deleted.",
  },
  {
    icon: <Building2 size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "Two ways in",
    body: "File online, or have a Barangay Administrator record it at the hall.",
  },
  {
    icon: <ShieldCheck size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "Scoped access",
    body: "A barangay sees its own records. The municipal office sees the whole picture.",
  },
];

/**
 * The four answers a first-time visitor actually asks, cut to a sentence each.
 * The long-form versions live on /help.
 */
const faqs = [
  {
    q: "Who may file?",
    a: "Any resident of a participating barangay, online or in person. Anonymous filing is allowed, though a contact number lets the barangay update you.",
  },
  {
    q: "What do I need?",
    a: "The barangay where it happened, a description, the date and place, and photographs if you have them.",
  },
  {
    q: "How long does it take?",
    a: "It depends on the concern. The record shows every step, so you can see where it is without calling.",
  },
  {
    q: "Who can see it?",
    a: "The barangay handling it and the DILG Municipal Office. Contact details are handled under the Data Privacy Act.",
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
  const resolved = complaints.filter((c) => ["Resolved", "Closed"].includes(c.status)).length;
  const resolvedShare = filedRecords > 0 ? Math.round((resolved / filedRecords) * 100) : 0;
  // Newest record for the hero docket. Undefined on an empty register, which the
  // card shows honestly rather than filling with a placeholder complaint.
  const latestComplaint = [...complaints].sort((a, b) =>
    b.dateFiled.localeCompare(a.dateFiled)
  )[0];

  return (
    <>
      {/* Hero — tinted field (30%) with one accent action (10%) */}
      <section className="relative overflow-hidden border-b border-border-tint bg-tint-50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,var(--tint-200)_0%,transparent_70%)]"
        />
        <div className="relative mx-auto max-w-[1200px] px-5 pb-14 pt-14 sm:px-8 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
            <div>
              <p className="section-mark rise">
                <span className="live-dot" aria-hidden="true" />
                Official complaint service · Lidlidda, Ilocos Sur
              </p>
              <span className="accent-rule rise rise-1 mt-5 block" aria-hidden="true" />
              <h1 className="rise rise-1 mt-5 text-[40px] font-semibold leading-[1.02] tracking-[-0.034em] text-text-primary sm:text-[52px] lg:text-[58px]">
                Report a concern.
                <br />
                <span className="text-[#3A5A98]">Watch it get fixed.</span>
              </h1>
              <p className="rise rise-2 on-tint-secondary mt-5 max-w-[46ch] text-[16px] leading-[1.55] text-text-secondary">
                One record from the first message to the last action. You get a
                tracking number and can follow every step.
              </p>

              <div className="rise rise-2 mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/sign-in"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-[14px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover"
                >
                  File a complaint
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-border-tint bg-surface px-5 text-[14px] font-medium text-text-primary shadow-xs transition-colors hover:bg-tint-25"
                >
                  Track a complaint
                </Link>
              </div>

              <dl className="rise rise-3 mt-9 flex flex-wrap items-end gap-x-8 gap-y-4">
                {[
                  { value: activeBarangays, label: "barangays", sub: "participating" },
                  { value: filedRecords, label: "records", sub: "on file" },
                  { value: `${resolvedShare}%`, label: "resolved", sub: "or closed" },
                ].map((stat, i) => (
                  <div key={stat.label} className={i > 0 ? "border-l border-border-tint pl-8" : ""}>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.055em] text-text-muted">
                      {stat.label}
                    </dt>
                    <dd>
                      <span className="figure mt-1.5 block text-[26px] text-text-primary">
                        {stat.value}
                      </span>
                      <span className="mt-1 block text-[11.5px] leading-tight text-text-muted">
                        {stat.sub}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/*
              One object, not a fake browser window: the municipal seal over a
              record docket. The seal is the anchor; the docket behind it shows
              what the system actually produces.
            */}
            <div className="relative flex flex-col items-center">
              <SealCrest size={150} />
              <div className="rise rise-2 mt-6 w-full max-w-[330px] rounded-xl border border-border-tint bg-surface p-3.5 shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-border-tint pb-2.5">
                  <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-text-muted">
                    <Inbox size={12} aria-hidden="true" />
                    Latest filing
                  </span>
                  <span className="tnum text-[11px] font-medium text-brand-blue">
                    {latestComplaint?.trackingNumber ?? "No records yet"}
                  </span>
                </div>
                <p className="mt-2.5 truncate text-[13px] font-medium text-text-primary">
                  {latestComplaint?.title ?? "Your first complaint will appear here."}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  {latestComplaint ? (
                    <StatusBadge status={latestComplaint.status} />
                  ) : (
                    <span className="text-[11.5px] text-text-muted">
                      The register starts empty.
                    </span>
                  )}
                  <span className="text-[11px] text-text-faint">
                    {latestComplaint ? latestComplaint.dateFiled : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6">
        <StorageNotice />
      </div>

      {/* Services — neutral ground (60%) */}
      <section
        id="services"
        aria-labelledby="services-heading"
        className="mx-auto max-w-[1200px] px-5 pb-16 pt-14 sm:px-8 lg:pb-20 lg:pt-16"
      >
        <div className="max-w-xl">
          <p className="section-mark">Start here</p>
          <h2
            id="services-heading"
            className="mt-2.5 text-[30px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
          >
            What do you need to do?
          </h2>
        </div>
        <ServiceDirectory />
      </section>

      {/* Process — tinted band (30%) */}
      <section aria-labelledby="process-heading" className="band-tint section-y">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
            <div>
              <p className="section-mark">How it works</p>
              <h2
                id="process-heading"
                className="mt-2.5 text-[30px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
              >
                Four stages, one record
              </h2>
              <p className="on-tint-secondary mt-3 max-w-[44ch] text-[14px] leading-relaxed text-text-secondary">
                Online and walk-in complaints enter the same queue. Each stage is
                written down, so the history stays auditable.
              </p>
              <PointList points={points} tint className="mt-6" />
            </div>
            <div className="rounded-lg border border-border-tint bg-surface p-5 shadow-xs sm:p-7">
              <ProcessDiagram />
              <Link
                href="/how-to-file"
                className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
              >
                Read the full filing procedure
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Accountability — neutral ground (60%) */}
      <section
        aria-labelledby="accountability-heading"
        className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20"
      >
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <p className="section-mark">Accountability</p>
            <h2
              id="accountability-heading"
              className="mt-2.5 max-w-[26ch] text-[30px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
            >
              Built for residents, reviewed by the municipality
            </h2>
            <PointList
              className="mt-6"
              points={[
                {
                  title: "Who filed, who acted",
                  body: "Every record names its complainant, its assignment, and the personnel who worked it.",
                },
                {
                  title: "Nothing is erased",
                  body: "Status history is append-only, which is what makes the audit trail worth reading.",
                },
                {
                  title: "Barangay-scoped",
                  body: "Each barangay administrator works only inside their own records.",
                },
                {
                  title: "Data Privacy Act",
                  body: "Personal details are limited to what processing the complaint requires.",
                },
              ]}
            />
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/about" className="text-[13px] font-medium text-brand-blue hover:underline">
                About the system
              </Link>
              <Link href="/privacy" className="text-[13px] font-medium text-brand-blue hover:underline">
                Privacy notice
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border-tint bg-tint-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-text-primary">
                  Online through the resident portal
                </h3>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-medium text-[var(--success-700)]">
                  <span className="h-1 w-1 rounded-full bg-[var(--success-600)]" aria-hidden="true" />
                  Available
                </span>
              </div>
              <p className="on-tint-muted mt-1.5 text-[13px] leading-relaxed">
                Register once, then file with evidence attached and follow the status.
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
                <span className="shrink-0 rounded-md bg-[var(--gray-100)] px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                  Office hours
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
                An administrator records it for you and prints your acknowledgment.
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

      {/* Questions + contact — tinted band (30%) */}
      <section aria-labelledby="faq-heading" className="band-tint">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_300px] lg:gap-16">
          <div>
            <p className="section-mark">Questions</p>
            <h2
              id="faq-heading"
              className="mt-2.5 text-[30px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
            >
              The short answers
            </h2>
            <div className="mt-6 overflow-hidden rounded-lg border border-border-tint bg-surface">
              {faqs.map((faq, i) => (
                <details
                  key={faq.q}
                  className="group border-b border-border-tint last:border-b-0"
                  open={i === 0}
                >
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-5 px-4 py-3.5 text-[14px] font-medium text-text-primary">
                    {faq.q}
                    <span
                      className="shrink-0 text-[16px] font-normal leading-none text-text-muted transition-transform duration-150 group-open:rotate-45"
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
            <div className="rounded-lg border border-border-tint bg-surface p-4 shadow-xs">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Municipal Hall
              </h2>
              <address className="mt-3 space-y-3 text-[13px] not-italic leading-relaxed">
                <IconRow icon={<MapPin size={15} aria-hidden="true" />}>
                  <span className="text-text-secondary">
                    Poblacion, Lidlidda
                    <br />
                    Ilocos Sur
                  </span>
                </IconRow>
                <IconRow icon={<Phone size={15} aria-hidden="true" />}>
                  <a
                    href="tel:+63776330100"
                    className="tnum text-text-secondary hover:text-text-primary hover:underline"
                  >
                    (077) 633-0100
                  </a>
                </IconRow>
                <IconRow icon={<Mail size={15} aria-hidden="true" />}>
                  <a
                    href="mailto:complaints@lidlidda.gov.ph"
                    className="break-all text-text-secondary hover:text-text-primary hover:underline"
                  >
                    complaints@lidlidda.gov.ph
                  </a>
                </IconRow>
              </address>
              <p className="mt-3 border-t border-border-tint pt-3 text-[12px] text-text-muted">
                Monday to Friday, 8:00 AM to 5:00 PM
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
