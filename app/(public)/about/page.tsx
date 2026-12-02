import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Landmark, Users, ShieldCheck, FileText } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

export const metadata: Metadata = {
  title: "About BaraAction — Municipality of Lidlidda",
};

const roles = [
  {
    icon: Landmark,
    title: "DILG Municipal Office — Super Administrator",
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
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <div className="flex items-center gap-4">
          <MunicipalSeal size={60} />
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-text-primary">
              About BaraAction
            </h1>
            <p className="mt-0.5 text-[13.5px] text-text-secondary">
              Community Complaint Handling System · Municipality of Lidlidda,
              Ilocos Sur
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-4 text-[14.5px] leading-relaxed text-text-secondary">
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

      <hr className="section-rule my-10" />

      <h2 className="text-[20px] font-semibold tracking-tight text-text-primary">
        System roles and responsibilities
      </h2>
      <div className="mt-6 grid md:grid-cols-3 gap-5">
        {roles.map((role) => (
          <div key={role.title} className="bg-surface border border-border rounded-lg p-5">
            <role.icon size={21} className="text-brand-blue" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="mt-3 text-[15px] font-semibold text-text-primary leading-snug">
              {role.title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
              {role.description}
            </p>
          </div>
        ))}
      </div>

      <hr className="section-rule my-10" />

      <div className="grid lg:grid-cols-2 gap-10">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-text-primary">
            Design principles
          </h2>
          <ul className="mt-4 space-y-3">
            {[
              ["Accountability", "Every complaint and action is recorded in a traceable timeline."],
              ["Accessibility", "Online and walk-in channels serve residents with varying levels of digital access."],
              ["Transparency", "Complainants can monitor status and view actions taken on their complaints."],
              ["Data protection", "Personal information is handled in accordance with the Data Privacy Act of 2012."],
            ].map(([title, desc]) => (
              <li key={title} className="flex gap-3">
                <ShieldCheck size={18} className="text-brand-green mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-[14px] font-semibold text-text-primary">{title}</h3>
                  <p className="mt-0.5 text-[13px] text-text-secondary">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-surface-muted border border-[#D7E0F1] rounded-lg p-6">
          <h2 className="text-[17px] font-semibold text-text-primary">
            Institutional information
          </h2>
          <dl className="mt-4 space-y-3 text-[13px]">
            <div className="flex justify-between gap-4 border-b border-[#D7E0F1] pb-2.5">
              <dt className="text-text-muted">System</dt>
              <dd className="text-text-primary font-medium text-right">BaraAction</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#D7E0F1] pb-2.5">
              <dt className="text-text-muted">Municipality</dt>
              <dd className="text-text-primary font-medium text-right">Lidlidda, Ilocos Sur</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#D7E0F1] pb-2.5">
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
            className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
          >
            Learn how to file a complaint
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}