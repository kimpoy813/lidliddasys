import Link from "next/link";
import type { ReactNode } from "react";
import { BaraActionMark } from "@/components/brand/mark";
import { MunicipalSeal } from "@/components/brand/seal";
import { RouteFocus } from "@/components/ui/route-focus";

/**
 * Account access. A two-panel layout: an editorial statement on the left,
 * the form on a raised card on the right.
 */
export function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[0.92fr_1.08fr]">
      {/* Statement panel — the institutional plate. The seal, the municipal
          line, and the three guarantees of the record, set as a ruled index
          rather than as icon cards. */}
      <div
        aria-hidden="true"
        className="on-field relative hidden flex-col justify-between overflow-hidden bg-field px-12 py-12 lg:flex"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--paper-50) 1px, transparent 1px)",
            backgroundSize: "80px 100%",
          }}
        />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <BaraActionMark size={38} priority />
            <MunicipalSeal size={34} priority />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[16px] font-semibold tracking-[-0.02em] text-[var(--paper-50)]">
                BaraAction
              </span>
              <span className="mt-1 font-mono text-[9.5px] tracking-[0.03em] text-[var(--accent-200)]">
                Municipality of Lidlidda
              </span>
            </span>
          </Link>

          <span className="mt-14 block h-[2px] w-9 bg-[var(--gold-500)] animate-[rule-draw_620ms_cubic-bezier(0.22,0.61,0.36,1)_both]" aria-hidden="true" />
          <h1 className="mt-6 max-w-[19ch] text-[38px] font-semibold leading-[1.04] tracking-[-0.034em] text-[var(--paper-50)]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-5 max-w-[42ch] text-[14px] leading-[1.72] text-[var(--paper-200)]">
              {subtitle}
            </p>
          )}
        </div>

        <ol className="relative mt-14 max-w-[44ch] border-t border-field-line">
          {[
            {
              n: "01",
              heading: "Confidential by default",
              desc: "Complaint details are visible only to authorised personnel.",
            },
            {
              n: "02",
              heading: "Every action is recorded",
              desc: "The full audit trail of a complaint is kept, permanently.",
            },
            {
              n: "03",
              heading: "Updates as they happen",
              desc: "Status changes are pushed to the resident who filed.",
            },
          ].map(({ n, heading, desc }) => (
            <li key={heading} className="grid grid-cols-[auto_1fr] gap-4 border-b border-field-line py-3.5">
              <span className="font-mono text-[10.5px] leading-5 text-[var(--gold-400)]">{n}</span>
              <div>
                <p className="text-[13.5px] font-semibold leading-5 text-[var(--paper-50)]">
                  {heading}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-5 text-[var(--paper-200)]">{desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="relative font-mono text-[10px] tracking-[0.03em] text-[var(--accent-200)]">
          Supervised by the DILG Municipal Office
        </p>
      </div>

      {/* Form panel — the only thing on this page a visitor acts on. It is the
          <main> landmark: the statement panel opposite is decorative and would
          otherwise be read out before the form on small screens. */}
      <main
        id="auth-main"
        className="flex flex-col items-center justify-center px-5 py-10 sm:px-10"
      >
        <RouteFocus targetId="auth-main" />
        <div className="w-full max-w-[392px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BaraActionMark size={34} priority />
            <MunicipalSeal size={30} priority />
            <div>
              <p className="font-heading text-[16px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
                BaraAction
              </p>
              <p className="mt-1 font-mono text-[9.5px] tracking-[0.03em] text-text-muted">
                Municipality of Lidlidda
              </p>
            </div>
          </div>
          {children}
        </div>
        <div className="mt-10 h-[2px] w-full max-w-[392px] bg-[var(--gold-500)]" aria-hidden="true" />
      </main>
    </div>
  );
}
