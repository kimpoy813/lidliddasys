import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";

const serviceLinks = [
  { href: "/how-to-file", label: "How to file a complaint" },
  { href: "/track", label: "Track a complaint" },
  { href: "/how-to-file#walk-in", label: "Walk-in assistance" },
  { href: "/help", label: "Help and support" },
];

const agencyLinks = [
  { href: "/about", label: "About BaraAction" },
  { href: "/about#roles", label: "Roles and responsibilities" },
  { href: "/privacy", label: "Privacy notice" },
  { href: "/sign-in", label: "Personnel sign in" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-brand-navy text-white">
      <div className="h-1 w-full bg-brand-gold" aria-hidden="true" />
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3.5">
              <MunicipalSeal size={54} />
              <div>
                <div className="font-heading text-[22px] font-bold leading-tight">
                  BaraAction
                </div>
                <div className="text-[12.5px] leading-tight text-white/70">
                  Community Complaint Handling System
                </div>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-white/75">
              An official complaint handling platform for residents of the
              Municipality of Lidlidda, Ilocos Sur, under the supervision of the
              DILG Municipal Office.
            </p>
            <p className="mt-4 text-[13px] text-white/55">
              Republic of the Philippines
            </p>
          </div>

          <nav aria-labelledby="footer-services">
            <p
              id="footer-services"
              className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-brand-gold"
            >
              Services
            </p>
            <ul className="mt-4 space-y-0">
              {serviceLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-9 items-center text-[14.5px] text-white/75 hover:text-white hover:underline hover:decoration-brand-gold hover:underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-agency">
            <p
              id="footer-agency"
              className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-brand-gold"
            >
              The Office
            </p>
            <ul className="mt-4 space-y-0">
              {agencyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-9 items-center text-[14.5px] text-white/75 hover:text-white hover:underline hover:decoration-brand-gold hover:underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="border-t border-white/20 py-8">
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <p className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-white/55">
                Municipal Hall
              </p>
              <address className="mt-2 text-[14px] not-italic leading-relaxed text-white/80">
                Poblacion, Lidlidda
                <br />
                Ilocos Sur, Philippines
              </address>
            </div>
            <div>
              <p className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-white/55">
                Contact
              </p>
              <address className="mt-2 space-y-1 text-[14px] not-italic leading-relaxed text-white/80">
                <p>
                  <a
                    href="tel:+63776330100"
                    className="tnum hover:text-white hover:underline hover:underline-offset-4"
                  >
                    (077) 633-0100
                  </a>
                </p>
                <p>
                  <a
                    href="mailto:complaints@lidlidda.gov.ph"
                    className="break-all hover:text-white hover:underline hover:underline-offset-4"
                  >
                    complaints@lidlidda.gov.ph
                  </a>
                </p>
              </address>
            </div>
            <div>
              <p className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-white/55">
                Office hours
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-white/80">
                Monday to Friday
                <br />
                8:00 AM to 5:00 PM
                <br />
                <span className="text-white/55">Except public holidays</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/20 py-6 text-[13px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur. All
            rights reserved.
          </p>
          <p>BaraAction v1.0 · Demonstration system</p>
        </div>
      </div>
    </footer>
  );
}
