import type { Metadata } from "next";
import { Landmark, Users, FileText } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";
import {
  PageIntro,
  PageBody,
  SectionHead,
  ArrowLink,
  FactStrip,
  PointList,
} from "@/components/ui/page";
import { RecordsShieldIllustration } from "@/components/graphics/illustrations";

export const metadata: Metadata = {
  title: "About BaraAction | Municipality of Lidlidda",
};

const roles = [
  {
    icon: <Landmark size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "DILG Municipal Office",
    tag: "Super Administrator",
    body: "Oversight across barangays, accounts, and consolidated reports.",
  },
  {
    icon: <Users size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "Barangay Administrator",
    tag: "Per barangay",
    body: "Validates complaints, records walk-ins, assigns personnel, documents actions.",
  },
  {
    icon: <FileText size={16} strokeWidth={1.9} aria-hidden="true" />,
    title: "Resident",
    tag: "Self-service",
    body: "Files online, attaches evidence, tracks progress, confirms the fix.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="The system"
        title="About BaraAction"
        description="The complaint system of the Municipality of Lidlidda, Ilocos Sur. One record per concern, from filing to resolution."
        aside={<MunicipalSeal size={76} />}
      />

      <PageBody>
        <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:gap-14">
          <div>
            <FactStrip
              facts={[
                { label: "Municipality", value: "Lidlidda" },
                { label: "Province", value: "Ilocos Sur" },
                { label: "Supervising office", value: "DILG" },
                { label: "Version", value: "1.0.0" },
              ]}
            />

            <h2 className="mt-8 text-[22px] font-semibold tracking-[-0.022em] text-text-primary">
              What it does
            </h2>
            <PointList
              className="mt-4"
              points={[
                {
                  title: "One record, two channels",
                  body: "A complaint filed online and one filed at the hall are the same object, numbered the same way.",
                },
                {
                  title: "A written history",
                  body: "Each status change records who made it. The timeline cannot be rewritten.",
                },
                {
                  title: "Barangay control",
                  body: "Each barangay works inside its own records, with municipal oversight above it.",
                },
                {
                  title: "Visible to the complainant",
                  body: "A resident sees the same status the barangay sees, without asking for it.",
                },
              ]}
            />
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border-tint bg-tint-50 p-5">
              <RecordsShieldIllustration className="mx-auto w-full max-w-[190px]" />
              <h2 className="mt-4 text-[14px] font-semibold text-text-primary">
                Personal data stays with the case
              </h2>
              <p className="on-tint-muted mt-1.5 text-[12.5px] leading-relaxed">
                Contact details are visible only to the personnel handling the
                complaint, under the Data Privacy Act of 2012.
              </p>
              <ArrowLink href="/privacy" className="mt-3">
                Privacy notice
              </ArrowLink>
            </div>
          </aside>
        </div>

        <section id="roles" className="mt-14 scroll-mt-24">
          <SectionHead
            eyebrow="Access control"
            title="Who can do what"
            description="Three roles, each with a fixed scope inside the record."
          />
          <div className="mt-6 grid items-stretch gap-3 md:grid-cols-3">
            {roles.map((role) => (
              <div
                key={role.title}
                className="flex h-full flex-col rounded-lg border border-border-tint bg-tint-50 p-5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-surface text-accent-700">
                  {role.icon}
                </span>
                <h3 className="mt-3 text-[14px] font-semibold text-text-primary">
                  {role.title}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.05em] text-accent-700">
                  {role.tag}
                </p>
                <p className="on-tint-muted mt-2 text-[13px] leading-relaxed">
                  {role.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <SectionHead
            eyebrow="Principles"
            title="Four rules the system is built on"
          />
          <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border-tint bg-border-tint sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Accountability", "Every action is attributable."],
              ["Accessibility", "Online and in person, equally."],
              ["Transparency", "The complainant sees what the office sees."],
              ["Data protection", "Collected for the case, kept for the case."],
            ].map(([title, desc]) => (
              <div key={title} className="bg-surface px-4 py-5">
                <h3 className="text-[13px] font-semibold text-text-primary">{title}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-text-muted">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </PageBody>
    </>
  );
}
