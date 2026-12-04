import Link from "next/link";
import type { ReactNode } from "react";
import { MunicipalSeal } from "@/components/brand/seal";
import { RouteFocus } from "@/components/ui/route-focus";
import { ShieldCheck, FileText, Bell } from "lucide-react";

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
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      {/* Statement panel — the 30% field, carrying the illustration weight */}
      <div
        aria-hidden="true"
        className="relative hidden flex-col justify-between overflow-hidden border-r border-border-tint bg-tint-50 px-12 py-12 lg:flex"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,var(--tint-200)_0%,transparent_70%)]"
        />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <MunicipalSeal size={36} priority />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[15px] font-semibold tracking-[-0.02em] text-text-primary">
                BaraAction
              </span>
              <span className="mt-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-text-muted">
                Municipality of Lidlidda
              </span>
            </span>
          </Link>

          <span className="mt-16 block h-[3px] w-8 rounded-full bg-accent-600" aria-hidden="true" />
          <h1 className="mt-5 max-w-[20ch] text-[36px] font-semibold leading-[1.08] tracking-[-0.028em] text-text-primary">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-[44ch] text-[14px] leading-[1.7] text-text-secondary">
              {subtitle}
            </p>
          )}
        </div>

        <ul className="relative mt-16 max-w-[46ch] space-y-4">
          {[
            {
              icon: ShieldCheck,
              heading: "Confidential by default",
              desc: "Complaint details are visible only to authorised personnel.",
            },
            {
              icon: FileText,
              heading: "Every action is recorded",
              desc: "The full audit trail of a complaint is kept, permanently.",
            },
            {
              icon: Bell,
              heading: "Updates as they happen",
              desc: "Status changes are pushed to the resident who filed.",
            },
          ].map(({ icon: Icon, heading, desc }) => (
            <li key={heading} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-tint bg-surface shadow-xs">
                <Icon size={14} className="text-accent-600" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-semibold leading-5 text-text-primary">
                  {heading}
                </p>
                <p className="on-tint-muted mt-0.5 text-[12.5px] leading-5">{desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="relative text-[11px] text-text-muted">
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
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <MunicipalSeal size={34} priority />
            <div>
              <p className="font-heading text-[15px] font-semibold leading-none tracking-[-0.02em] text-text-primary">
                BaraAction
              </p>
              <p className="mt-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-text-muted">
                Municipality of Lidlidda
              </p>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
