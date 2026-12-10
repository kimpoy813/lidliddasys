import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LocalizedText } from "@/components/i18n/language-provider";


export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Account recovery"
      subtitle="BaraAction does not currently send password-reset emails. Contact the Municipal Office for account-recovery assistance."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        <LocalizedText>Password reset is not available online
      </LocalizedText></h2>
      <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
        <LocalizedText>This page cannot reset your password or send an email. Use the Municipal
        Office contact details to ask for help with your account.
      </LocalizedText></p>
      <a
        href="tel:+63776330100"
        className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-brand-blue underline underline-offset-4"
      >
        <LocalizedText>Office contact details
        </LocalizedText><ArrowRight size={15} aria-hidden="true" />
      </a>
      <Link
        href="/sign-in"
        className="mt-5 touch-target-compact flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <LocalizedText>Back to sign in
      </LocalizedText></Link>
    </AuthShell>
  );
}
