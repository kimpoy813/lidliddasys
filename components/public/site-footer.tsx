import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";

const columns = [
  {
    heading: "Services",
    links: [
      { href: "/how-to-file", label: "How to file a complaint" },
      { href: "/track", label: "Track a complaint" },
      { href: "/how-to-file#walk-in", label: "Walk-in assistance" },
      { href: "/help", label: "Help and support" },
    ],
  },
  {
    heading: "The office",
    links: [
      { href: "/about", label: "About BaraAction" },
      { href: "/about#roles", label: "Roles and responsibilities" },
      { href: "/privacy", label: "Privacy notice" },
      { href: "/sign-in", label: "Personnel sign in" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-brand-navy bg-surface">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <div className="grid gap-10 py-11 md:grid-cols-[1.6fr_1fr_1fr] md:gap-12">
          <div>
            <div className="flex items-start gap-3">
              <MunicipalSeal size={44} />
              <div>
                <p className="font-heading text-[18px] font-semibold leading-tight text-brand-navy">
                  BaraAction
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-text-secondary">
                  Community Complaint Handling System
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-[42ch] text-[13px] leading-relaxed text-text-secondary">
              An official complaint handling service of the Municipality of
              Lidlidda, Ilocos Sur, operating under the DILG Municipal Office.
            </p>
            <address className="mt-4 space-y-1 text-[13px] not-italic leading-relaxed text-text-secondary">
              <p>Municipal Hall, Poblacion, Lidlidda, Ilocos Sur</p>
              <p>
                <a
                  href="tel:+63776330100"
                  className="tnum underline decoration-1 underline-offset-4 hover:text-brand-navy"
                >
                  (077) 633-0100
                </a>
                <span className="mx-2 text-border" aria-hidden="true">
                  ·
                </span>
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="underline decoration-1 underline-offset-4 hover:text-brand-navy"
                >
                  complaints@lidlidda.gov.ph
                </a>
              </p>
              <p className="text-text-muted">
                Monday to Friday, 8:00 AM to 5:00 PM, except public holidays
              </p>
            </address>
          </div>

          {columns.map((col) => (
            <nav key={col.heading} aria-labelledby={`footer-${col.heading}`}>
              <p
                id={`footer-${col.heading}`}
                className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-text-muted"
              >
                {col.heading}
              </p>
              <ul className="mt-3">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="flex min-h-8 items-center text-[13px] text-text-secondary hover:text-brand-navy hover:underline hover:decoration-1 hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border py-5 text-[12.5px] text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur.
            Republic of the Philippines.
          </p>
          <p>Demonstration system</p>
        </div>
      </div>
    </footer>
  );
}
