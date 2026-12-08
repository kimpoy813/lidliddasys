import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail } from "lucide-react";
import { ServiceDirectory } from "@/components/public/service-directory";
import { PointList, IconRow } from "@/components/ui/page";
import { ProcessDiagram } from "@/components/graphics/process-diagram";

const faqs = [
  {
    q: "Who may file?",
    a: "Residents of a participating barangay can file online or in person. Anonymous filing is supported.",
  },
  {
    q: "What do I need?",
    a: "Choose the barangay, describe the concern, and include the date and place. Photos are optional.",
  },
  {
    q: "How long does it take?",
    a: "Timing varies by concern and barangay; BaraAction does not give a completion estimate. Check the status or contact the office.",
  },
  {
    q: "Who can see a complaint?",
    a: "A linked resident and authorized staff can access case details. For records with public tracking enabled, anyone with a valid number can see a limited status summary.",
  },
];

export default function HomePage() {
  return (
    <>
      <section
        id="services"
        aria-labelledby="services-heading"
        className="border-b border-border"
      >
        <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14">
          <p className="section-mark">Official complaint service · Lidlidda, Ilocos Sur</p>
          <h1
            id="services-heading"
            className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.028em] text-text-primary sm:text-[40px]"
          >
            What do you need to do?
          </h1>
          <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-text-secondary">
            File a concern, check a status, or find the right procedure. When
            enabled for a record, public tracking shows a limited summary—not
            the complaint description or staff notes.
          </p>
          <div className="mt-6">
            <ServiceDirectory />
          </div>
        </div>
      </section>

      <section aria-labelledby="process-heading" className="band-tint section-y">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
            <div>
              <p className="section-mark">After filing</p>
              <h2
                id="process-heading"
                className="mt-2.5 text-[30px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
              >
                One record, with dated status changes
              </h2>
              <p className="on-tint-secondary mt-3 max-w-[44ch] text-[14px] leading-relaxed text-text-secondary">
                Online and walk-in complaints use the same record. The public
                tracker shows available status and date entries, not the full
                case history or staff notes.
              </p>
              <Link
                href="/how-to-file"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
              >
                Filing procedure
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="border-y border-border-tint bg-surface px-4 py-5 sm:px-7">
              <ProcessDiagram />
              <Link
                href="/how-to-file"
                className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
              >
                Read the filing procedure
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="tracking-scope-heading"
        className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 lg:py-16"
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_300px] lg:gap-16">
          <div>
            <p className="section-mark">Tracking and access</p>
            <h2
              id="tracking-scope-heading"
              className="mt-2.5 max-w-[28ch] text-[28px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
            >
              What the public tracker shows
            </h2>
            <PointList
              className="mt-5"
              points={[
                {
                  title: "Status and dates",
                  body: "For a record with public tracking enabled, a lookup returns its current status, barangay, filing and update dates, and available status/date entries.",
                },
                {
                  title: "No case notes",
                  body: "Public tracking does not return complainant contact details, complaint descriptions, or staff names.",
                },
                {
                  title: "More detail requires access",
                  body: "A linked resident or authorized staff member must sign in and verify the tracking number to open the full case record.",
                },
              ]}
            />
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/about" className="text-[13px] font-medium text-brand-blue hover:underline">
                About BaraAction
              </Link>
              <Link href="/privacy" className="text-[13px] font-medium text-brand-blue hover:underline">
                Privacy notice
              </Link>
            </div>
          </div>

          <aside className="border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <h2 className="text-[14px] font-semibold text-text-primary">
              Filing in person
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
              A barangay administrator can record a walk-in complaint and provide
              a printed acknowledgment with its tracking number.
            </p>
            <Link
              href="/how-to-file#walk-in"
              className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
            >
              Walk-in procedure
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="band-tint">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_300px] lg:gap-16 lg:py-16">
          <div>
            <p className="section-mark">Questions</p>
            <h2
              id="faq-heading"
              className="mt-2.5 text-[28px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary"
            >
              Common questions
            </h2>
            <div className="mt-5 overflow-hidden border-y border-border-tint bg-surface">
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
                  <p className="max-w-[70ch] px-4 pb-4 text-[14px] leading-[1.7] text-text-secondary">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            <Link
              href="/help"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
            >
              Help and support
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <aside className="border-t border-border-tint pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <h2 className="text-[12px] font-medium text-text-muted">Municipal Office</h2>
            <address className="mt-3 space-y-3 text-[13px] not-italic leading-relaxed">
              <IconRow icon={<MapPin size={15} aria-hidden="true" />}>
                <span className="text-text-secondary">
                  Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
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
          </aside>
        </div>
      </section>
    </>
  );
}
