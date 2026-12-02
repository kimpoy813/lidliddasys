import Link from "next/link";
import { ChevronRight, MapPin, Phone, Mail } from "lucide-react";
import { DemoNotice } from "@/components/ui/demo-notice";

const services = [
  {
    number: "01",
    title: "File an online complaint",
    description:
      "Submit a complaint through the resident portal. You will receive a tracking number for monitoring.",
    href: "/sign-in",
    action: "Sign in to file",
  },
  {
    number: "02",
    title: "Track an existing complaint",
    description:
      "Enter your tracking number to view the current status and actions taken on your complaint.",
    href: "/track",
    action: "Open complaint tracker",
  },
  {
    number: "03",
    title: "Visit your barangay office",
    description:
      "Walk-in complaints are accepted at your barangay hall. Bring a valid ID and supporting details.",
    href: "/how-to-file#walk-in",
    action: "Read walk-in procedure",
  },
  {
    number: "04",
    title: "Learn how BaraAction works",
    description:
      "Understand the complaint handling process, required information, and your rights as a complainant.",
    href: "/how-to-file",
    action: "Read the process",
  },
];

const steps = [
  {
    number: "01",
    title: "Submit your complaint",
    description:
      "File online through the resident portal or visit your barangay hall for walk-in assistance.",
  },
  {
    number: "02",
    title: "Receive a tracking number",
    description:
      "Each complaint is assigned a unique reference number for monitoring and follow-up.",
  },
  {
    number: "03",
    title: "Barangay review and assignment",
    description:
      "The Barangay Administrator validates the complaint and assigns it to appropriate personnel.",
  },
  {
    number: "04",
    title: "Action and resolution",
    description:
      "Actions taken are documented and the complainant is notified of status changes until resolution.",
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
    q: "Can I file a complaint on behalf of another person?",
    a: "Yes. Walk-in complaints may be recorded by the Barangay Administrator on behalf of residents. Please inform the barangay personnel of the complainant's details and the circumstances of the complaint.",
  },
  {
    q: "Is my personal information kept confidential?",
    a: "Personal information is used only for complaint processing and is accessible only to authorized personnel handling your complaint, in accordance with the Data Privacy Act of 2012.",
  },
];

export default function HomePage() {
  return (
    <>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5">
        <DemoNotice />
      </div>

      {/* Hero: editorial two-column, no decorative icon row */}
      <section className="bg-surface border-b border-border mt-5">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-start">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="gold-rule" aria-hidden="true" />
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
                  Municipality of Lidlidda, Ilocos Sur
                </p>
              </div>
              <h1 className="mt-4 text-[34px] sm:text-[40px] lg:text-[42px] font-bold leading-[1.15] tracking-tight text-brand-navy">
                Community complaints, handled with accountability.
              </h1>
              <p className="mt-5 text-[15.5px] leading-relaxed text-text-secondary max-w-[540px]">
                BaraAction provides residents of participating barangays in
                Lidlidda with an accessible platform for filing complaints,
                monitoring progress, and receiving updates on actions taken.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center h-11 px-5 text-[14.5px] font-medium text-white bg-primary rounded-md hover:bg-primary-hover transition-colors"
                >
                  File a Complaint
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center h-11 px-5 text-[14.5px] font-medium text-text-primary bg-surface border border-border rounded-md hover:bg-[#F8F9FB] transition-colors"
                >
                  Track My Complaint
                </Link>
              </div>
              <dl className="mt-8 grid grid-cols-3 gap-4 max-w-[480px] border-t border-border pt-5">
                <div>
                  <dt className="text-[11.5px] text-text-muted">Channels</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-text-primary">
                    Online and walk-in
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-text-muted">Tracking</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-text-primary">
                    Unique reference
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-text-muted">Records</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-text-primary">
                    Documented actions
                  </dd>
                </div>
              </dl>
            </div>

            {/* Information panel: no fabricated photography */}
            <div className="bg-[#F8F9FB] border border-border rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-surface">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  How your complaint is handled
                </h2>
                <p className="mt-0.5 text-[12.5px] text-text-secondary">
                  A clear process from submission to resolution.
                </p>
              </div>
              <ol className="divide-y divide-border">
                {steps.map((step) => (
                  <li key={step.number} className="flex gap-4 px-5 py-4">
                    <span className="tnum text-[13px] font-semibold text-brand-blue pt-0.5">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-[14px] font-semibold text-text-primary">
                        {step.title}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-text-secondary">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Service directory: numbered rows, not identical icon cards */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-[260px_1fr] gap-8">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight text-text-primary">
              Services
            </h2>
            <p className="mt-2 text-[13.5px] text-text-secondary leading-relaxed">
              Choose a service to begin. Walk-in assistance is available at your
              barangay hall during office hours.
            </p>
          </div>
          <ol className="border-t border-border">
            {services.map((service) => (
              <li key={service.number} className="border-b border-border">
                <Link
                  href={service.href}
                  className="group grid sm:grid-cols-[44px_1fr_auto] gap-2 sm:gap-5 items-baseline py-4 hover:bg-[#FAFBFC] transition-colors px-2 -mx-2 rounded-sm"
                >
                  <span className="tnum text-[12.5px] font-semibold text-brand-blue">
                    {service.number}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-text-primary">
                      {service.title}
                    </span>
                    <span className="mt-0.5 block text-[12.5px] leading-relaxed text-text-secondary">
                      {service.description}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue">
                    {service.action}
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* About: two-column narrative with a bordered filing options list */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 grid lg:grid-cols-2 gap-10">
          <div>
            <span className="gold-rule" aria-hidden="true" />
            <h2 className="mt-4 text-[22px] font-semibold tracking-tight text-text-primary">
              About the platform
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              BaraAction is the community complaint handling system of the
              Municipality of Lidlidda. It provides a single record for complaints
              filed online and at the barangay hall, allowing residents and
              authorized personnel to monitor actions taken from submission to
              resolution.
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              The system supports the three-level structure of municipal complaint
              handling: the DILG Municipal Office, barangay administrators, and
              residents.
            </p>
            <Link
              href="/about"
              className="mt-5 inline-block text-[13.5px] font-medium text-brand-blue underline underline-offset-4 hover:text-primary-hover"
            >
              Read about the system
            </Link>
          </div>

          <div className="divide-y divide-border border-y border-border">
            <div className="py-4">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Online filing
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                Register for a resident account to file complaints, upload
                supporting evidence, and receive status updates.
              </p>
              <Link
                href="/register"
                className="mt-2 inline-block text-[12.5px] font-medium text-brand-blue underline underline-offset-4"
              >
                Create resident account
              </Link>
            </div>
            <div className="py-4">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Walk-in filing
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                Visit your barangay hall during office hours. The Barangay
                Administrator will record your complaint and issue a tracking
                number.
              </p>
              <Link
                href="/how-to-file#walk-in"
                className="mt-2 inline-block text-[12.5px] font-medium text-brand-blue underline underline-offset-4"
              >
                Read walk-in requirements
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy and assistance: asymmetric split with a definition list */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10">
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight text-text-primary">
              Privacy and confidentiality
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-text-secondary">
              BaraAction collects personal information only for the purpose of
              processing complaints. Information is accessible to authorized
              personnel involved in handling the complaint and is retained in
              accordance with applicable records management policies. The system
              is designed in accordance with the principles of the Data Privacy
              Act of 2012.
            </p>
            <Link
              href="/privacy"
              className="mt-4 inline-block text-[13px] font-medium text-brand-blue underline underline-offset-4"
            >
              Read the privacy notice
            </Link>
          </div>

          <div className="border-l-2 border-brand-gold pl-5">
            <h2 className="text-[16px] font-semibold text-text-primary">
              Contact and assistance
            </h2>
            <p className="mt-1.5 text-[12.5px] text-text-secondary">
              For assistance with filing or tracking a complaint, contact:
            </p>
            <address className="mt-4 not-italic space-y-3 text-[13px]">
              <p className="flex items-start gap-2.5">
                <MapPin size={16} className="text-text-muted mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-text-secondary">
                  Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Phone size={16} className="text-text-muted mt-0.5 shrink-0" aria-hidden="true" />
                <span className="tnum text-text-secondary">(077) 633-0100</span>
              </p>
              <p className="flex items-start gap-2.5">
                <Mail size={16} className="text-text-muted mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-text-secondary">complaints@lidlidda.gov.ph</span>
              </p>
            </address>
            <p className="mt-4 text-[12px] text-text-muted">
              Office hours: Monday to Friday, 8:00 AM to 5:00 PM, except public
              holidays.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ: two-column disclosure list */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
          <h2 className="text-[20px] font-semibold tracking-tight text-text-primary">
            Frequently asked questions
          </h2>
          <div className="mt-6 grid lg:grid-cols-2 gap-x-12 gap-y-0">
            {faqs.map((faq, i) => (
              <details
                key={faq.q}
                className="group border-b border-border py-4"
                open={i === 0}
              >
                <summary className="flex items-start justify-between gap-4 cursor-pointer list-none text-[14px] font-medium text-text-primary">
                  {faq.q}
                  <ChevronRight
                    size={17}
                    className="shrink-0 mt-0.5 text-text-muted transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-[13px] leading-relaxed text-text-secondary pr-6">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}