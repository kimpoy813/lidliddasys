import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  FileSearch,
  Building2,
  BookOpen,
  CheckCircle2,
  ShieldCheck,
  Clock3,
  MapPin,
  Phone,
  Mail,
  ChevronRight,
} from "lucide-react";

const services = [
  {
    icon: ClipboardList,
    title: "File an Online Complaint",
    description:
      "Submit a complaint through the resident portal. You will receive a tracking number for monitoring.",
    href: "/sign-in",
    action: "Start filing",
  },
  {
    icon: FileSearch,
    title: "Track an Existing Complaint",
    description:
      "Enter your tracking number to view the current status and actions taken on your complaint.",
    href: "/track",
    action: "Track complaint",
  },
  {
    icon: Building2,
    title: "Visit Your Barangay Office",
    description:
      "Walk-in complaints are accepted at your barangay hall. Bring a valid ID and supporting details.",
    href: "/how-to-file#walk-in",
    action: "Walk-in procedure",
  },
  {
    icon: BookOpen,
    title: "Learn How BaraAction Works",
    description:
      "Understand the complaint handling process, required information, and your rights as a complainant.",
    href: "/how-to-file",
    action: "View process",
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
      {/* Hero — editorial two-column */}
      <section className="bg-surface border-b border-border">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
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
                  className="inline-flex items-center gap-2 h-11 px-5 text-[14.5px] font-medium text-white bg-primary rounded-md hover:bg-primary-hover transition-colors"
                >
                  File a Complaint
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center gap-2 h-11 px-5 text-[14.5px] font-medium text-text-primary bg-surface border border-border rounded-md hover:bg-[#F8F9FB] transition-colors"
                >
                  Track My Complaint
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-brand-green" aria-hidden="true" />
                  Confidential handling
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={15} className="text-brand-blue" aria-hidden="true" />
                  Status tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-brand-blue" aria-hidden="true" />
                  Documented actions
                </span>
              </div>
            </div>

            {/* Information panel — no fabricated photography */}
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

      {/* Quick service directory */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight text-text-primary">
              Services
            </h2>
            <p className="mt-1 text-[13.5px] text-text-secondary">
              Select a service to begin. Walk-in assistance is available at your
              barangay hall.
            </p>
          </div>
        </div>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 border border-border rounded-lg bg-surface divide-y sm:divide-y-0 sm:divide-x divide-border overflow-hidden">
          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group p-5 hover:bg-[#FAFBFC] transition-colors"
            >
              <service.icon
                size={21} 
                className="text-brand-blue"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="mt-3 text-[14.5px] font-semibold text-text-primary leading-snug">
                {service.title}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-text-secondary">
                {service.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue group-hover:gap-1.5 transition-all">
                {service.action}
                <ChevronRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* About + filing options */}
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
              className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-brand-blue hover:underline"
            >
              Read more about BaraAction
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="border border-border rounded-lg p-5">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Online filing
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
                Register for a resident account to file complaints, upload
                supporting evidence, and receive status updates.
              </p>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue hover:underline"
              >
                Create resident account
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="border border-border rounded-lg p-5">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Walk-in filing
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
                Visit your barangay hall during office hours. The Barangay
                Administrator will record your complaint and issue a tracking
                number.
              </p>
              <Link
                href="/how-to-file#walk-in"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue hover:underline"
              >
                View requirements
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy and assistance */}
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
              className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
            >
              Read the privacy notice
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="bg-surface-muted border border-[#D7E0F1] rounded-lg p-5">
            <h2 className="text-[16px] font-semibold text-text-primary">
              Contact and assistance
            </h2>
            <p className="mt-1.5 text-[12.5px] text-text-secondary">
              For assistance with filing or tracking a complaint, contact:
            </p>
            <ul className="mt-4 space-y-3 text-[13px]">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-text-secondary">
                  Municipal Hall, Poblacion, Lidlidda, Ilocos Sur
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-text-secondary">(077) 633-0100</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-text-secondary">complaints@lidlidda.gov.ph</span>
              </li>
            </ul>
            <p className="mt-4 text-[12px] text-text-muted">
              Office hours: Monday to Friday, 8:00 AM – 5:00 PM, except public
              holidays.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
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