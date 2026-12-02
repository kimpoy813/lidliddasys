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
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.05fr] bg-surface">
      {/* Institutional branding panel */}
      <div className="bg-brand-navy text-white flex flex-col justify-between px-8 py-10 lg:px-12 lg:py-12 relative">
        <div className="h-[3px] w-14 bg-brand-gold absolute top-0 left-8 lg:left-12" aria-hidden="true" />
        <div>
          <Link href="/" className="inline-flex items-center gap-3.5">
            <MunicipalSeal size={52} priority />
            <div>
              <div className="text-[21px] font-bold leading-tight">BaraAction</div>
              <div className="text-[12px] text-white/65 leading-tight">
                Community Complaint Handling System
              </div>
            </div>
          </Link>
          <p className="mt-2 text-[12px] text-white/50">
            Municipality of Lidlidda, Ilocos Sur
          </p>

          <div className="mt-10 max-w-md">
            <h1 className="text-[24px] lg:text-[26px] font-semibold leading-snug">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 text-[13.5px] leading-relaxed text-white/65">
                {subtitle}
              </p>
            )}
          </div>

          <ul className="mt-8 space-y-4 max-w-md">
            {[
              { icon: ShieldCheck, heading: "Confidential complaint handling", desc: "Your information is accessible only to authorized personnel." },
              { icon: FileText, heading: "Documented actions", desc: "Every action taken is recorded in the complaint timeline." },
              { icon: Bell, heading: "Status notifications", desc: "Receive updates as your complaint is processed." },
            ].map(({ icon: Icon, heading, desc }) => (
              <li key={heading} className="flex gap-3">
                <Icon size={18} className="text-brand-gold mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="text-[13.5px] font-medium">{heading}</p>
                  <p className="text-[12.5px] text-white/55 mt-0.5">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-10 text-[11.5px] text-white/40">
          Under the supervision of the DILG Municipal Office
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">{children}</div>
      </div>
    </div>
  );
}