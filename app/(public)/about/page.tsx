import type { Metadata } from "next";
import { SealCrest } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import {
  PageBody,
  SectionHead,
  ArrowLink,
  FactStrip,
  PointList,
} from "@/components/ui/page";
import { RecordsShieldIllustration } from "@/components/graphics/illustrations";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "About BaraAction | Municipality of Lidlidda",
};

const roles = [
  {
    title: "DILG Municipal Office",
    tag: "Municipal scope",
    body: "Can review municipal-wide records and reports, subject to the account’s permissions.",
  },
  {
    title: "Barangay Administrator",
    tag: "Assigned barangay",
    body: "Reviews complaints for the barangay, records walk-ins, and updates case status.",
  },
  {
    title: "Resident",
    tag: "Linked complaints",
    body: "Can file online and open complaints linked to the account after verifying the tracking number. A linked resident can respond to a recorded resolution.",
  },
];

const principles = [
  ["Accountability", "Status changes are dated. Selected administrative actions are written to a separate audit log."],
  ["Access", "Staff access is limited by account role and barangay scope."],
  ["Public tracking", "The public lookup shows a limited status summary, not the full case record."],
  ["Filing", "Residents can file online or have a walk-in complaint recorded at the barangay hall."],
];

export default function AboutPage() {
  return (
    <>
      <section
        aria-labelledby="about-heading"
        className="civic-ledger-hero border-b border-border-tint bg-tint-50"
      >
        <div className="civic-ledger-hero__inner">
          <div className="civic-ledger-hero__copy">
            <span className="gold-rule" aria-hidden="true" />
            <p className="civic-ledger-hero__context">
              <LocalizedText>The system</LocalizedText>
            </p>
            <h1 id="about-heading" className="civic-ledger-hero__title">
              <LocalizedText>About BaraAction</LocalizedText>
            </h1>
            <p className="civic-ledger-hero__description">
              <LocalizedText>BaraAction records online and walk-in community complaints for the Municipality of Lidlidda, Ilocos Sur. Status and timing depend on the office handling each concern.</LocalizedText>
            </p>
          </div>
          <div className="about-page-hero__art">
            <div className="about-page-hero__composition">
              <div className="about-page-hero__brand">
                <BrandArtwork
                  variant="horizontal"
                  alt="BaraAction — Community Complaint Management"
                  priority
                  className="about-page-hero__logo"
                />
              </div>
              <div className="about-page-hero__seal">
                <SealCrest size={88} />
                <span className="about-page-hero__seal-label">
                  <LocalizedText>Official Municipal Seal</LocalizedText>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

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
              <LocalizedText>What it does
            </LocalizedText></h2>
            <PointList
              className="mt-4"
              points={[
                {
                  title: "One record",
                  body: "Online and walk-in complaints are stored as complaint records and receive tracking numbers.",
                },
                {
                  title: "Dated status history",
                  body: "Status changes create dated entries. Selected administrative actions are recorded separately; the audit log is not a complete history, and retention periods must be confirmed with the Municipal Office.",
                },
                {
                  title: "Role-based access",
                  body: "Staff access follows municipal or assigned-barangay scope. Individual case details require a tracking-number verification.",
                },
              ]}
            />
          </div>

          <aside>
            <div className="border-t border-border pt-4">
              <RecordsShieldIllustration className="mx-auto w-full max-w-[190px]" />
              <h2 className="mt-4 text-[14px] font-semibold text-text-primary">
                <LocalizedText>Personal information and tracking
              </LocalizedText></h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>A linked resident and authorized staff can access complaint
                details within their permissions. For records with public
                tracking enabled, anyone with a valid number can see a limited
                status summary; it does not show contact details or case descriptions.
              </LocalizedText></p>
              <ArrowLink href="/privacy" className="mt-3">
                <LocalizedText>Privacy notice
              </LocalizedText></ArrowLink>
            </div>
          </aside>
        </div>

        <section id="roles" className="mt-14 scroll-mt-28">
          <SectionHead
            eyebrow="Access control"
            title="Who can do what"
            description="Access depends on the account role and the complaint being opened."
          />
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {roles.map((role) => (
              <li
                key={role.title}
                className="grid gap-1 py-4 sm:grid-cols-[220px_1fr] sm:gap-6"
              >
                <div>
                  <h3 className="text-[14px] font-semibold text-text-primary">
                    <LocalizedText>{role.title}</LocalizedText>
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-text-muted"><LocalizedText>{role.tag}</LocalizedText></p>
                </div>
                <p className="text-[14px] leading-relaxed text-text-secondary">
                  <LocalizedText>{role.body}</LocalizedText>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14">
          <SectionHead eyebrow="Principles" title="How the system is used" />
          <dl className="mt-5 grid gap-x-8 sm:grid-cols-2">
            {principles.map(([title, description]) => (
              <div key={title} className="border-b border-border py-3">
                <dt className="text-[13px] font-semibold text-text-primary"><LocalizedText>{title}</LocalizedText></dt>
                <dd className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                  <LocalizedText>{description}</LocalizedText>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </PageBody>
    </>
  );
}
