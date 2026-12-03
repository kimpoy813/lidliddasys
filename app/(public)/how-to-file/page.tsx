import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, FileText, MapPin, Clock, AlertCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "How to File a Complaint | BaraAction",
};

const requirements = [
  "Your full name and contact number (unless filing anonymously)",
  "The barangay where the incident occurred",
  "A clear description of the complaint",
  "Date and location of the incident",
  "Supporting evidence such as photographs, if available",
];

const categories = [
  ["Road and Drainage", "Damaged roads, clogged canals, flooding"],
  ["Waste Management", "Uncollected garbage, illegal dumping"],
  ["Street Lighting", "Non-functional or damaged streetlights"],
  ["Water Supply", "Low pressure, service interruptions"],
  ["Public Safety", "Safety hazards and concerns"],
  ["Noise and Nuisance", "Disturbance beyond permitted hours"],
  ["Sanitation", "Stagnant water, septic and sanitation concerns"],
  ["Public Infrastructure", "Damaged public facilities"],
  ["Animal Control", "Stray animals and related concerns"],
  ["Other", "Concerns not covered by the categories above"],
];

export default function HowToFilePage() {
  return (
    <div className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Procedure</p>
        <h1 className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.018em] text-brand-navy">
          How to file a complaint
        </h1>
        <p className="mt-3 text-[16px] text-text-secondary leading-relaxed">
          Complaints may be filed online through the resident portal or in person
          at your barangay hall. Both channels create a single complaint record
          with a unique tracking number.
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="space-y-10">
          <section className="border-t-2 border-brand-navy bg-surface p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center bg-brand-navy font-heading text-[17px] font-semibold text-white">
                1
              </span>
              <h2 className="font-heading text-[22px] font-semibold text-brand-navy">File online</h2>
            </div>
            <ol className="mt-4 space-y-3">
              {[
                "Sign in to your resident account, or create one if you are a first-time user.",
                "Select File a Complaint and complete the four-step form.",
                "Review your information and submit the complaint.",
                "Save the tracking number displayed after submission.",
              ].map((step, i) => (
                <li key={i} className="flex gap-3 text-[16px] leading-relaxed text-text-secondary">
                  <CheckCircle2 size={19} className="text-brand-green mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <Link
              href="/sign-in"
              className="mt-5 inline-flex h-11 items-center gap-2 bg-primary px-5 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Sign in to file
            </Link>
          </section>

          <section id="walk-in" className="scroll-mt-24 border-t-2 border-brand-navy bg-surface p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center bg-brand-navy font-heading text-[17px] font-semibold text-white">
                2
              </span>
              <h2 className="font-heading text-[22px] font-semibold text-brand-navy">
                File at your barangay hall
              </h2>
            </div>
            <p className="mt-3 text-[16px] leading-relaxed text-text-secondary">
              Visit the barangay hall where the incident occurred during office
              hours. A Barangay Administrator will record your complaint and
              provide a printed acknowledgment with your tracking number.
            </p>
            <ul className="mt-4 space-y-2.5">
              {requirements.map((req) => (
                <li key={req} className="flex gap-2.5 text-[16px] leading-relaxed text-text-secondary">
                  <FileText size={18} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
                  {req}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-start gap-2.5  bg-[#F7F1E1] border border-[#F0DFB0] px-3.5 py-3">
              <AlertCircle size={17} className="text-[#7A5312] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-[15px] text-[#6B430C] leading-relaxed">
                For emergencies or immediate threats to public safety, contact
                your barangay office or the appropriate emergency service
                directly. BaraAction is not an emergency response system.
              </p>
            </div>
          </section>

          <section id="categories" className="scroll-mt-24">
            <h2 className="font-heading text-[26px] font-semibold text-brand-navy">
              Complaint categories
            </h2>
            <p className="mt-2 text-[16px] leading-relaxed text-text-secondary">
              Choose the category closest to your concern. The barangay may
              recategorize the complaint during review.
            </p>
            <div className="mt-4 overflow-hidden border-2 border-brand-navy bg-surface">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Examples</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map(([name, examples]) => (
                    <tr key={name}>
                      <td className="font-medium whitespace-nowrap">{name}</td>
                      <td className="text-text-secondary">{examples}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <div id="after-filing" className="scroll-mt-24 border-t-4 border-brand-gold bg-surface-muted p-6">
            <h2 className="font-heading text-[20px] font-semibold text-brand-navy">
              What happens after filing
            </h2>
            <ol className="mt-4 space-y-4">
              {[
                ["Validation", "The Barangay Administrator reviews the complaint details."],
                ["Assignment", "The complaint is assigned to appropriate personnel."],
                ["Action", "Actions taken are documented in the complaint record."],
                ["Resolution", "The complaint is marked resolved and the complainant is notified."],
              ].map(([title, desc], i) => (
                <li key={title} className="flex gap-3">
                  <span className="tnum text-[12.5px] font-semibold text-brand-blue pt-0.5">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="font-heading text-[16px] font-semibold text-brand-navy">{title}</h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-text-secondary">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="border border-border bg-surface p-6">
            <h2 className="font-heading text-[18px] font-semibold text-brand-navy">
              Office hours
            </h2>
            <div className="mt-3 flex items-start gap-2.5 text-[15px] leading-relaxed text-text-secondary">
              <Clock size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span>Monday to Friday, 8:00 AM – 5:00 PM, except public holidays.</span>
            </div>
            <div className="mt-3 flex items-start gap-2.5 text-[15px] leading-relaxed text-text-secondary">
              <MapPin size={16} className="text-brand-blue mt-0.5 shrink-0" aria-hidden="true" />
              <span>Your respective barangay hall, Municipality of Lidlidda.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}