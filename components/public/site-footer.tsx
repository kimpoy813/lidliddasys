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
    heading: "Organisation",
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
    <footer className="mt-auto border-t border-border-tint bg-tint-50">
      <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.7fr_1fr_1fr] md:gap-14">
          <div>
            <div className="flex items-center gap-2.5">
              <MunicipalSeal size={36} />
              <div>
                <p className="font-heading text-[15px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
                  BaraAction
                </p>
                <p className="mt-1 text-[11px] text-text-muted">
                  Community Complaint Handling System
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-[44ch] text-[13px] leading-relaxed text-text-muted">
              An official complaint handling service of the Municipality of
              Lidlidda, Ilocos Sur, operating under the DILG Municipal Office.
            </p>
            <address className="mt-4 space-y-1 text-[13px] not-italic leading-relaxed text-text-muted">
              <p>Municipal Hall, Poblacion, Lidlidda, Ilocos Sur</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href="tel:+63776330100"
                  className="tnum text-text-secondary underline decoration-[var(--gray-300)] underline-offset-2 hover:text-text-primary hover:decoration-text-secondary"
                >
                  (077) 633-0100
                </a>
                <span className="text-border-strong" aria-hidden="true">
                  ·
                </span>
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="text-text-secondary underline decoration-[var(--gray-300)] underline-offset-2 hover:text-text-primary hover:decoration-text-secondary"
                >
                  complaints@lidlidda.gov.ph
                </a>
              </p>
            </address>
          </div>

          {columns.map((col) => (
            <nav key={col.heading} aria-labelledby={`footer-${col.heading}`}>
              <p
                id={`footer-${col.heading}`}
                className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                {col.heading}
              </p>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-text-secondary transition-colors hover:text-text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-5 text-[12.5px] text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur.
            Republic of the Philippines.
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning-600)]" aria-hidden="true" />
            Demonstration system
          </p>
        </div>
      </div>
    </footer>
  );
}
