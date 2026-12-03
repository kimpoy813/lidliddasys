import type { Metadata } from "next";
import { Landmark, Users, ShieldCheck, FileText } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";
import {
  PageIntro,
  PageBody,
  Panel,
  SectionHead,
  ArrowLink,
} from "@/components/ui/page";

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
    <>
      <PageIntro
        eyebrow="The system"
        title="About BaraAction"
        description="Community Complaint Handling System of the Municipality of Lidlidda, Ilocos Sur."
        aside={<MunicipalSeal size={72} />}
      />

      <PageBody>
        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <div className="prose-civic max-w-[68ch]">
            <p>
              BaraAction is the community complaint handling system of the
              Municipality of Lidlidda, Ilocos Sur. It provides a centralized
              platform for recording, assigning, monitoring, and resolving
              complaints from residents of participating barangays.
            </p>
            <p>
              The system maintains a single record for complaints received online
              and through walk-in assistance at the barangay hall. Each complaint
              is assigned a unique tracking number, and all actions taken are
              documented in an auditable timeline. Residents may monitor the
              status of their complaints and are notified of significant updates.
            </p>
            <p>
              BaraAction operates under the supervision of the DILG Municipal
              Office, which provides municipal-level oversight while preserving
              barangay-specific access control over local complaint records.
            </p>
          </div>

          <Panel className="h-fit">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Institutional information
            </h2>
            <dl className="mt-4 space-y-2.5 text-[13px]">
              {[
                ["System", "BaraAction"],
                ["Municipality", "Lidlidda, Ilocos Sur"],
                ["Supervising office", "DILG Municipal Office"],
                ["System version", "1.0.0"],
              ].map(([label, value], i, arr) => (
                <div
                  key={label}
                  className={`flex items-baseline justify-between gap-4 ${
                    i < arr.length - 1 ? "border-b border-border pb-2.5" : ""
                  }`}
                >
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="text-right font-medium text-text-primary">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <ArrowLink href="/how-to-file" className="mt-4 border-t border-border pt-3">
              Learn how to file a complaint
            </ArrowLink>
          </Panel>
        </div>

        <section id="roles" className="mt-14 scroll-mt-24">
          <SectionHead
            eyebrow="Access control"
            title="Roles and responsibilities"
            description="Each role has a defined scope of access and action within the complaint record."
          />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {roles.map((role) => (
              <Panel key={role.title}>
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent-50">
                  <role.icon
                    size={16}
                    className="text-accent-700"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="mt-3 text-[15px] font-semibold text-text-primary">
                  {role.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                  {role.description}
                </p>
              </Panel>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <SectionHead
            eyebrow="Principles"
            title="Design principles"
            description="The rules the system is built to follow."
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              ["Accountability", "Every complaint and action is recorded in a traceable timeline."],
              ["Accessibility", "Online and walk-in channels serve residents with varying levels of digital access."],
              ["Transparency", "Complainants can monitor status and view actions taken on their complaints."],
              ["Data protection", "Personal information is handled in accordance with the Data Privacy Act of 2012."],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="flex gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs"
              >
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--success-600)]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-[13.5px] font-semibold text-text-primary">
                    {title}
                  </h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-text-muted">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </PageBody>
    </>
  );
}
