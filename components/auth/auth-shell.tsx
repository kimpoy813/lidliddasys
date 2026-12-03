import Link from "next/link";
import type { ReactNode } from "react";
import { MunicipalSeal } from "@/components/brand/seal";
import { ShieldCheck, FileText, Bell } from "lucide-react";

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
    <div className="grid min-h-screen bg-surface lg:grid-cols-[1fr_1.05fr]">
      {/* Institutional branding panel */}
      <div className="relative flex flex-col justify-between border-t-4 border-brand-gold bg-brand-navy px-8 py-10 text-white lg:px-12 lg:py-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3.5">
            <MunicipalSeal size={56} priority />
            <div>
              <div className="font-heading text-[24px] font-bold leading-tight">
                BaraAction
              </div>
              <div className="text-[13px] leading-tight text-white/75">
                Community Complaint Handling System
              </div>
            </div>
          </Link>
          <p className="mt-2 text-[13px] text-white/60">
            Municipality of Lidlidda, Ilocos Sur
          </p>

          <div className="mt-10 max-w-md">
            <h1 className="font-heading text-[28px] font-bold leading-snug lg:text-[32px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 text-[16px] leading-relaxed text-white/75">
                {subtitle}
              </p>
            )}
          </div>

          <ul className="mt-8 max-w-md divide-y divide-white/15 border-t border-white/15">
            {[
              { icon: ShieldCheck, heading: "Confidential complaint handling", desc: "Your information is accessible only to authorized personnel." },
              { icon: FileText, heading: "Documented actions", desc: "Every action taken is recorded in the complaint timeline." },
              { icon: Bell, heading: "Status notifications", desc: "Receive updates as your complaint is processed." },
            ].map(({ icon: Icon, heading, desc }) => (
              <li key={heading} className="flex gap-3.5 py-3.5">
                <Icon size={20} className="mt-0.5 shrink-0 text-brand-gold" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="font-heading text-[16px] font-bold">{heading}</p>
                  <p className="mt-0.5 text-[14px] text-white/70">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-10 text-[13px] text-white/55">
          Under the supervision of the DILG Municipal Office
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px]">{children}</div>
      </div>
    </div>
  );
}