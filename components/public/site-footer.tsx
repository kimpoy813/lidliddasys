import Link from "next/link";
import { BaraActionMark } from "@/components/brand/mark";
import { MunicipalSeal } from "@/components/brand/seal";
import { FooterOrnament } from "@/components/graphics/footer-ornament";

const columns = [
  {
    heading: "Services",
    links: [
      { href: "/how-to-file", label: "How to file a complaint" },
      { href: "/track", label: "Track a complaint" },
      { href: "/how-to-file#walk-in", label: "Walk-in assistance" },
      { href: "/ordinances", label: "Ordinances and penalties" },
      { href: "/help", label: "Help and support" },
      { href: "/install", label: "Install BaraAction" },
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

/**
 * Site footer.
 *
 * The institutional plate, closed by a gold hairline at the top: the same
 * mark the header opens with, so the sheet is bracketed. This is the one
 * large saturated field on the public site — it is structure ("this is the
 * municipality's chrome"), not decoration, so it uses the same navy as the
 * sidebar and the page mastheads.
 *
 * The seal keeps its original pixels. Its white box was cleared at the source
 * (`scripts/make-seal-transparent.py`), so it sits on the navy field directly:
 * no disc, no white plate, no crop. The white inside the ring is part of the
 * artwork and stays.
 */
export function SiteFooter() {
  return (
    <footer className="on-field relative mt-auto overflow-hidden bg-field text-[var(--paper-50)]">
      <span className="block h-[2px] w-full bg-[var(--gold-500)]" aria-hidden="true" />
      <FooterOrnament
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -top-6 h-[280px] w-[380px] text-[var(--paper-50)]/[0.08]"
      />

      <div className="relative mx-auto max-w-[1180px] px-5 py-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.7fr_1fr_1fr] md:gap-14">
          <div>
            <div className="flex items-center gap-3.5">
              <BaraActionMark size={48} className="shrink-0" />
              <MunicipalSeal size={42} className="shrink-0" />
              <div>
                <p className="font-heading text-[17px] font-semibold leading-none tracking-[-0.02em] text-[var(--paper-50)]">
                  BaraAction
                </p>
                <p className="mt-1.5 font-mono text-[9.5px] leading-none tracking-[0.03em] text-[var(--accent-200)]">
                  Community Complaint Handling System
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-[44ch] text-[13.5px] leading-relaxed text-[var(--paper-200)]">
              An official complaint handling service of the Municipality of
              Lidlidda, Ilocos Sur, operating under the DILG Municipal Office.
            </p>

            <address className="mt-4 space-y-1.5 text-[13.5px] not-italic leading-relaxed text-[var(--paper-200)]">
              <p>Municipal Hall, Poblacion, Lidlidda, Ilocos Sur</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href="tel:+63776330100"
                  className="num text-[var(--paper-50)] underline decoration-[var(--accent-300)] underline-offset-2 transition-colors hover:decoration-[var(--paper-50)]"
                >
                  (077) 633-0100
                </a>
                <span className="text-[var(--accent-300)]" aria-hidden="true">
                  ·
                </span>
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="text-[var(--paper-50)] underline decoration-[var(--accent-300)] underline-offset-2 transition-colors hover:decoration-[var(--paper-50)]"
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
                className="font-mono text-[9.5px] tracking-[0.06em] text-[var(--accent-200)]"
              >
                {col.heading}
              </p>
              <ul className="mt-3.5 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13.5px] text-[var(--paper-200)] transition-colors hover:text-[var(--paper-50)] hover:underline hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2.5 border-t border-field-line pt-5 text-[12px] text-[var(--accent-200)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur.
            Republic of the Philippines.
          </p>
          <p className="flex items-center gap-2 text-[var(--paper-200)]">
            <span className="h-1.5 w-1.5 bg-[var(--success-600)]" aria-hidden="true" />
            Official municipal service
          </p>
        </div>
      </div>
    </footer>
  );
}
