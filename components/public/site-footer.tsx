import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";
import { FooterOrnament } from "@/components/graphics/footer-ornament";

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

/**
 * Site footer, carried in the primary button blue.
 *
 * The identity at the bottom of the page is the same blue as the action at the
 * top of it, which closes the page and gives the accent a second, structural
 * home instead of scattering it. Text sits at white / 90 and / 75 strength,
 * both of which clear AA on this field.
 *
 * The seal keeps its original pixels. It is full-bleed by design — the black
 * ring reaches the edge of the square — so it is set inside a white disc with
 * a few pixels of margin. The seal's own background is pure white, so it meets
 * the disc seamlessly and nothing needs to be cropped, masked or recoloured.
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-primary text-white">
      <FooterOrnament
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -top-6 h-[280px] w-[380px] text-white/[0.13]"
      />

      <div className="relative mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.7fr_1fr_1fr] md:gap-14">
          <div>
            <div className="flex items-center gap-3.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-white/25">
                <MunicipalSeal size={50} />
              </span>
              <div>
                <p className="font-heading text-[16px] font-semibold leading-none tracking-[-0.02em] text-white">
                  BaraAction
                </p>
                <p className="mt-1.5 text-[11.5px] leading-none text-white/80">
                  Community Complaint Handling System
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-[44ch] text-[14px] leading-relaxed text-white/80">
              An official complaint handling service of the Municipality of
              Lidlidda, Ilocos Sur, operating under the DILG Municipal Office.
            </p>

            <address className="mt-4 space-y-1.5 text-[13px] not-italic leading-relaxed text-white/80">
              <p>Municipal Hall, Poblacion, Lidlidda, Ilocos Sur</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href="tel:+63776330100"
                  className="tnum text-white/90 underline decoration-white/40 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
                >
                  (077) 633-0100
                </a>
                <span className="text-white/50" aria-hidden="true">
                  ·
                </span>
                <a
                  href="mailto:complaints@lidlidda.gov.ph"
                  className="text-white/90 underline decoration-white/40 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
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
                className="text-[11px] font-semibold uppercase tracking-[0.07em] text-white/80"
              >
                {col.heading}
              </p>
              <ul className="mt-3.5 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2.5 border-t border-white/20 pt-5 text-[12.5px] text-white/80 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Municipality of Lidlidda, Ilocos Sur.
            Republic of the Philippines.
          </p>
          <p className="flex items-center gap-1.5 text-white/85">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--success-300)]"
              aria-hidden="true"
            />
            Official municipal service
          </p>
        </div>
      </div>
    </footer>
  );
}
