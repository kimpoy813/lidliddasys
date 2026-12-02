import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";

const footerLinks = [
  { href: "/about", label: "About BaraAction" },
  { href: "/how-to-file", label: "How to File a Complaint" },
  { href: "/track", label: "Track a Complaint" },
  { href: "/help", label: "Help and Support" },
  { href: "/privacy", label: "Privacy Notice" },
];

export function SiteFooter() {
  return (
    <footer className="bg-brand-navy text-white">
      <div className="h-[3px] bg-brand-gold" aria-hidden="true" />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <MunicipalSeal size={46} />
              <div>
                <div className="text-[17px] font-bold">BaraAction</div>
                <div className="text-[12px] text-white/65">
                  Community Complaint Handling System
                </div>
              </div>
            </div>
            <p className="mt-4 text-[12.5px] leading-relaxed text-white/65 max-w-sm">
              An official complaint handling platform for residents of the
              Municipality of Lidlidda, Ilocos Sur, under the supervision of the
              DILG Municipal Office.
            </p>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/50">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-white/75 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/50">
              Assistance
            </h3>
            <address className="mt-3 not-italic text-[13px] text-white/75 space-y-2 leading-relaxed">
              <p>Municipal Hall, Poblacion, Lidlidda, Ilocos Sur</p>
              <p>Telephone: (077) 633-0100</p>
              <p>Email: complaints@lidlidda.gov.ph</p>
              <p className="text-white/55">
                Office hours: Monday–Friday, 8:00 AM – 5:00 PM
              </p>
            </address>
          </div>
        </div>

        <div className="mt-9 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11.5px] text-white/45">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur. All
            rights reserved.
          </p>
          <p>BaraAction v1.0 · Community Complaint Handling System</p>
        </div>
      </div>
    </footer>
  );
}