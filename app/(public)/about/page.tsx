import type { Metadata } from "next";
import Link from "next/link";
import { Landmark, Users, ShieldCheck, FileText } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

export const metadata: Metadata = {
  title: "About BaraAction | Municipality of Lidlidda",
};

const roles = [
  {
    icon: Landmark,
    title: "DILG Municipal Office: Super Administrator",
    description:
      "Provides municipal oversight, monitors complaint handling across participating barangays, manages participating barangays and user accounts, and generates consolidated reports.",
  },
  {
    icon: Users,
    title: "Barangay Administrator",
    description:
      "Validates complaints, records walk-in complaints, assigns personnel, documents actions taken, updates complaint status, and maintains barangay complaint records.",
  },
  {
    icon: FileText,
    title: "Resident",
    description:
      "Files complaints online, uploads supporting evidence, monitors complaint progress through a tracking number, and provides feedback on resolution.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-12">
      <div className="max-w-3xl">
        <div className="flex items-center gap-4">
          <MunicipalSeal size={64} />
          <div>
            <p className="eyebrow">The system</p>
            <h1 className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.018em] text-brand-navy">
              About BaraAction
            </h1>
          </div>
        </div>
        <p className="mt-4 text-[16px] font-medium text-text-secondary">
          Community Complaint Handling System · Municipality of Lidlidda,
          Ilocos Sur
        </p>

        <div className="mt-6 space-y-4 border-t-2 border-brand-navy pt-6 text-[16px] leading-relaxed text-text-secondary">
          <p>
            BaraAction is the community complaint handling system of the
            Municipality of Lidlidda, Ilocos Sur. It provides a centralized
            platform for recording, assigning, monitoring, and resolving
            complaints from residents of participating barangays.
          </p>
          <p>
            The system maintains a single record for complaints received online
            and through walk-in assistance at the barangay hall. Each complaint is
            assigned a unique tracking number, and all actions taken are
            documented in an auditable timeline. Residents may monitor the status
            of their complaints and are notified of significant updates.
          </p>
          <p>
            BaraAction operates under the supervision of the DILG Municipal
            Office, which provides municipal-level oversight while preserving
            barangay-specific access control over local complaint records.
          </p>
        </div>
      </div>

      <section id="roles" className="mt-14 scroll-mt-24">
        <h2 className="font-heading text-[28px] font-semibold tracking-tight text-brand-navy">
          System roles and responsibilities
        </h2>
        <div className="mt-6 grid border-t-2 border-brand-navy md:grid-cols-3">
          {roles.map((role, i) => (
            <div
              key={role.title}
              className={`border-b border-border py-6 md:px-6 ${
                i === 0 ? "md:pl-0" : "md:border-l md:border-l-border"
              } ${i === roles.length - 1 ? "md:pr-0" : ""}`}
            >
              <role.icon size={24} className="text-brand-navy" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="mt-3 font-heading text-[18px] font-semibold leading-snug text-brand-navy">
                {role.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
                {role.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <hr className="my-12 border-border" />

      <div className="grid lg:grid-cols-2 gap-10">
        <div>
          <h2 className="font-heading text-[26px] font-semibold tracking-tight text-brand-navy">
            Design principles
          </h2>
          <ul className="mt-4 space-y-4">
            {[
              ["Accountability", "Every complaint and action is recorded in a traceable timeline."],
              ["Accessibility", "Online and walk-in channels serve residents with varying levels of digital access."],
              ["Transparency", "Complainants can monitor status and view actions taken on their complaints."],
              ["Data protection", "Personal information is handled in accordance with the Data Privacy Act of 2012."],
            ].map(([title, desc]) => (
              <li key={title} className="flex gap-3">
                <ShieldCheck size={18} className="text-brand-green mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="font-heading text-[17px] font-semibold text-brand-navy">{title}</h3>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-text-secondary">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="h-fit border-t-4 border-brand-gold bg-surface-muted p-6">
          <h2 className="font-heading text-[20px] font-semibold text-brand-navy">
            Institutional information
          </h2>
          <dl className="mt-4 space-y-3 text-[15px]">
            <div className="flex justify-between gap-4 border-b border-border pb-2.5">
              <dt className="text-text-muted">System</dt>
              <dd className="text-text-primary font-medium text-right">BaraAction</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-border pb-2.5">
              <dt className="text-text-muted">Municipality</dt>
              <dd className="text-text-primary font-medium text-right">Lidlidda, Ilocos Sur</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-border pb-2.5">
              <dt className="text-text-muted">Supervising office</dt>
              <dd className="text-text-primary font-medium text-right">DILG Municipal Office</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-muted">System version</dt>
              <dd className="text-text-primary font-medium text-right tnum">1.0.0</dd>
            </div>
          </dl>
          <Link
            href="/how-to-file"
            className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4 hover:text-primary-hover"
          >
            Learn how to file a complaint
          </Link>
        </div>
      </div>
    </div>
  );
}