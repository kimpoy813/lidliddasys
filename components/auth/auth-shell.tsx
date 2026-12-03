import Link from "next/link";
import type { ReactNode } from "react";
import { MunicipalSeal } from "@/components/brand/seal";

/**
 * Account access layout. The form sits on plain paper under a document
 * masthead; the left column carries a short statement of purpose and the
 * office's contact details rather than a promotional panel.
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
    <div className="min-h-screen bg-surface">
      <div className="mx-auto grid min-h-screen max-w-[1180px] lg:grid-cols-[1fr_460px]">
        {/* Statement column */}
        <div className="hidden flex-col justify-between border-b border-border px-8 py-10 lg:flex lg:border-b-0 lg:border-r lg:px-14 lg:py-12">
          <div>
            <Link href="/" className="flex items-start gap-3">
              <MunicipalSeal size={50} priority />
              <span>
                <span className="block font-heading text-[20px] font-semibold leading-none tracking-tight text-brand-navy">
                  BaraAction
                </span>
                <span className="mt-1.5 block text-[10.5px] uppercase leading-[1.5] tracking-[0.09em] text-text-secondary">
                  Municipality of Lidlidda, Ilocos Sur
                </span>
              </span>
            </Link>

            <h1 className="mt-12 max-w-[22ch] text-[32px] font-semibold leading-[1.12] tracking-[-0.018em] text-brand-navy">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-4 max-w-[42ch] text-[15px] leading-[1.7] text-text-secondary">
                {subtitle}
              </p>
            )}
          </div>

          <dl className="mt-12 max-w-[46ch] space-y-3 border-t border-border pt-6 text-[13px]">
            <div className="grid grid-cols-[130px_1fr] gap-3">
              <dt className="text-text-muted">Confidentiality</dt>
              <dd className="text-text-secondary">
                Complaint details are visible only to authorised personnel.
              </dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-3">
              <dt className="text-text-muted">Record keeping</dt>
              <dd className="text-text-secondary">
                Every action on a complaint is written to its timeline.
              </dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-3">
              <dt className="text-text-muted">Assistance</dt>
              <dd className="text-text-secondary">
                Municipal Hall,{" "}
                <a
                  href="tel:+63776330100"
                  className="tnum underline decoration-1 underline-offset-2 hover:text-brand-navy"
                >
                  (077) 633-0100
                </a>
              </dd>
            </div>
          </dl>
        </div>

        {/* Form column */}
        <div className="flex flex-col px-6 py-9 sm:px-10 lg:justify-center lg:py-12">
          <div className="mb-8 flex items-center gap-3 border-b border-border pb-5 lg:hidden">
            <MunicipalSeal size={40} priority />
            <div>
              <p className="font-heading text-[18px] font-semibold leading-none text-brand-navy">
                BaraAction
              </p>
              <p className="mt-1 text-[10.5px] uppercase tracking-[0.08em] text-text-muted">
                Municipality of Lidlidda
              </p>
            </div>
          </div>
          <div className="w-full max-w-[380px]">{children}</div>
          <p className="mt-10 text-[11px] text-text-muted">
            Supervised by the DILG Municipal Office
          </p>
        </div>
      </div>
    </div>
  );
}
