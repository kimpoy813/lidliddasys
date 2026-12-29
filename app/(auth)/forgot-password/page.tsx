import { AuthShell } from "@/components/auth/auth-shell";
import { LocalizedText } from "@/components/i18n/language-provider";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

/**
 * Account recovery, asked of the office rather than of an email server.
 *
 * BaraAction sends no email, so there is no "we have sent you a link" step to
 * fake. The form records the request on the account and notifies the Municipal
 * Office in-system; an administrator then issues a single-use link that the
 * account holder redeems here to choose a new password. The office telephone
 * number stays on the page because a person who cannot sign in may not be able
 * to wait for an in-system notice to be read.
 */
export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Account recovery"
      subtitle="BaraAction does not send password-reset emails. The Municipal Office will help you set a new password."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        <LocalizedText>Forgot your password?</LocalizedText>
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
        <LocalizedText>Enter the email address on your account and the Municipal Office will be
        notified. After verifying the request with you, the office sends a single-use link that
        lets you choose a new password yourself. Nobody at the office sees or sets your password.
        </LocalizedText>
      </p>

      <ForgotPasswordForm />
    </AuthShell>
  );
}
