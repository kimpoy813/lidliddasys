import Link from "next/link";
import {
  UserPlus,
  Building2,
  FilePlus2,
  ArrowRight,
  ShieldCheck,
  Check,
} from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";
import { Marker } from "@/components/ui/page";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * First-run panel.
 *
 * Shown only while the register is empty. An overview page with six zeroes and
 * two blank tables tells a new administrator nothing, so this replaces the
 * charts with the three things that actually need doing, in order. It is not a
 * marketing hero: it is a checklist, and it disappears the moment a real
 * complaint arrives.
 *
 * `hasBarangays` and `staffCount` are passed in rather than queried here so the
 * panel stays a pure component and the page keeps one round trip.
 */
export function FirstRunPanel({
  hasBarangays,
  staffCount,
}: {
  hasBarangays: boolean;
  staffCount: number;
}) {
  const steps: {
    icon: typeof Building2;
    title: string;
    bodyMessage: string;
    bodyValues?: Record<string, string | number>;
    href: string;
    action: string;
    done: boolean;
  }[] = [
    {
      icon: Building2,
      title: "Confirm the barangays",
      bodyMessage: hasBarangays
        ? "All participating barangays are recorded and active."
        : "No barangay is recorded yet. Add the barangays this deployment serves.",
      href: "/admin/barangays",
      action: "Open barangays",
      done: hasBarangays,
    },
    {
      icon: UserPlus,
      title: "Invite the barangay administrators",
      bodyMessage:
        staffCount > 1
          ? "{count} staff accounts exist. Add an administrator for each barangay that will handle complaints."
          : "Each barangay needs its own administrator. They are invited by email and set their own password.",
      bodyValues: staffCount > 1 ? { count: staffCount } : undefined,
      href: "/admin/users",
      action: "Open users",
      done: staffCount > 1,
    },
    {
      icon: FilePlus2,
      title: "Record the first complaint",
      bodyMessage:
        "Walk-in filings are encoded from the municipal side, entirely inside the same register residents see.",
      href: "/admin/complaints/new",
      action: "Encode a filing",
      done: false,
    },
  ];

  return (
    <section
      aria-labelledby="first-run-heading"
      className="rise overflow-hidden rounded-lg border border-border bg-surface shadow-xs"
    >
      <div className="flex flex-col gap-5 border-b border-border-tint bg-tint-25 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <MunicipalSeal size={52} />
          <div>
            <h2
              id="first-run-heading"
              className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-text-primary"
            >
              <LocalizedText>The register is empty
            </LocalizedText></h2>
            <p className="mt-1 max-w-[52ch] text-[14px] leading-relaxed text-text-muted">
              <LocalizedText>Nothing has been filed yet. Charts and totals appear as soon as
              the first record is entered, so start with the three steps below.
            </LocalizedText></p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border-tint bg-surface px-2.5 py-1.5 text-[11px] font-medium text-text-secondary shadow-xs">
          <ShieldCheck size={13} aria-hidden="true" className="text-[var(--success-600)]" />
          <LocalizedText>Ready to receive filings
        </LocalizedText></span>
      </div>

      <ol className="settle-group divide-y divide-border-tint">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3.5 px-5 py-4">
            <span
              className={`mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold ${
                step.done
                  ? "bg-[var(--success-600)] text-white"
                  : "border border-border-strong bg-surface text-text-secondary"
              }`}
              aria-hidden="true"
            >
              {step.done ? <Check size={13} strokeWidth={3} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-[13.5px] font-semibold text-text-primary">
                <LocalizedText>{step.title}</LocalizedText>
              </h3>
              <p className="mt-0.5 max-w-[68ch] text-[14px] leading-relaxed text-text-muted">
                <LocalizedText message={step.bodyMessage} values={step.bodyValues} />
              </p>
              <Link
                href={step.href}
                className="group mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
              >
                <LocalizedText>{step.action}</LocalizedText>
                <ArrowRight
                  size={13}
                  className="nudge-arrow"
                  aria-hidden="true"
                />
              </Link>
            </div>
            <Marker className="hidden pl-1 text-[13.5px] text-text-faint sm:flex">
              <step.icon size={16} strokeWidth={1.75} aria-hidden="true" />
            </Marker>
          </li>
        ))}
      </ol>
    </section>
  );
}
