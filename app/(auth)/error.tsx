"use client";

import { LocalizedText } from "@/components/i18n/language-provider";
import { AuthShell } from "@/components/auth/auth-shell";

/** Keeps service failures inside the same local-photo authentication shell. */
export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AuthShell
      title="Accounts cannot be checked right now"
      subtitle="The account service did not respond. Your password is fine — this is a connection problem on our side, and retrying usually clears it."
    >
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
      >
        <LocalizedText>Try again</LocalizedText>
      </button>
      <p className="mt-6 border-t border-border-tint pt-4 text-[12.5px] text-text-muted">
        <LocalizedText>Still stuck? Call the Municipal Office at</LocalizedText>{" "}
        <a href="tel:+63776330100" className="tnum font-medium text-brand-blue hover:underline">
          <LocalizedText>(077) 633-0100</LocalizedText>
        </a>
        <LocalizedText>.</LocalizedText>
      </p>
      {error.digest && (
        <p className="mt-2 text-[11.5px] text-text-faint">
          <LocalizedText>Reference: </LocalizedText><span className="tnum">{error.digest}</span>
        </p>
      )}
    </AuthShell>
  );
}
