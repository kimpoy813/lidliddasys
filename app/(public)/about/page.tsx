import type { Metadata } from "next";
import { Landmark, Users, FileText } from "lucide-react";
import { BaraActionMark } from "@/components/brand/mark";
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
    icon: <Landmark size={16} strokeWidth={1.75} aria-hidden="true" />,
    title: "DILG Municipal Office",
    tag: "Super Administrator",
    body: "Oversight across barangays, accounts, and consolidated reports.",
  },
  {
    icon: <Users size={16} strokeWidth={1.75} aria-hidden="true" />,
    title: "Barangay Administrator",
    tag: "Per barangay",
    body: "Validates complaints, records walk-ins, assigns personnel, documents actions.",
  },
  {
    icon: <FileText size={16} strokeWidth={1.75} aria-hidden="true" />,
    title: "Resident",
    tag: "Self-service",
    body: "Files online, tracks progress, and confirms the fix.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="The system"
        title="About BaraAction"
        description="The complaint system of the Municipality of Lidlidda, Ilocos Sur. One record per concern, from filing to resolution."
        aside={
          <div className="flex items-center gap-5">
            {/* The two marks side by side: the system, and the institution that
                operates it. The mark is what the tab and the home screen show;
                the seal is who is accountable for it. */}
            <BaraActionMark size={72} detail="full" />
            <MunicipalSeal size={76} />
          </div>
        }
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
                  title: "One record",
                  body: "Online and walk-in complaints are the same object, numbered the same way.",
                },
                {
                  title: "A written history",
                  body: "Each status change records who made it, and cannot be rewritten.",
                },
                {
                  title: "Barangay control",
                  body: "Each barangay works inside its own records, under municipal oversight.",
                },
              ]}
            />
          </div>

          <aside className="space-y-4">
            <div className="border border-border bg-surface">
              <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
                Personal data stays with the case
              </h2>
              <div className="px-4 pt-4">
                <RecordsShieldIllustration className="mx-auto w-full max-w-[170px]" />
              </div>
              <div className="px-4 pb-4">
              <p className="mt-3 text-[13px] leading-relaxed text-text-secondary">
                Contact details are visible only to the personnel handling the
                complaint, under the Data Privacy Act of 2012.
              </p>
              <ArrowLink href="/privacy" className="mt-2.5">
                Privacy notice
              </ArrowLink>
              </div>
            </div>
          </aside>
        </div>

        <section id="roles" className="mt-14 scroll-mt-28">
          <SectionHead
            eyebrow="Access control"
            title="Who can do what"
            description="Three roles, each with a fixed scope inside the record."
          />
          {/* Three roles set as one ruled register: number, role, scope, then
              what the role can actually do. No icon tiles. */}
          <dl className="mt-6 border-t border-border-strong">
            {roles.map((role, i) => (
              <div
                key={role.title}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-1 border-b border-border py-4 sm:grid-cols-[auto_minmax(0,210px)_minmax(0,1fr)]"
              >
                <span className="num pt-[3px] text-[12.5px] text-text-faint">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <dt className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-text-primary">
                    {role.title}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] text-accent-700">{role.tag}</span>
                </dt>
                <dd className="text-[12.5px] leading-relaxed text-text-secondary">
                  {role.body}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-14">
          <SectionHead
            eyebrow="Principles"
            title="Four rules the system is built on"
          />
          <div className="docket mt-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Accountability", "Every action is attributable."],
              ["Accessibility", "Online and in person, equally."],
              ["Transparency", "The complainant sees what the office sees."],
              ["Data protection", "Collected for the case, kept for the case."],
            ].map(([title, desc]) => (
              <div key={title}>
                <h3 className="text-[13px] font-semibold text-text-primary">{title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </PageBody>
    </>
  );
}
