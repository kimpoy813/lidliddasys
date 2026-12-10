import { AuthShell } from "@/components/auth/auth-shell";
import { LocalizedText } from "@/components/i18n/language-provider";

/** Loading state mirrors the shared photo-led authentication shell. */
export default function AuthLoading() {
  return (
    <AuthShell title="Loading form">
      <div className="space-y-4" role="status" aria-live="polite">
        <span className="sr-only"><LocalizedText>Loading form</LocalizedText></span>
        <div className="h-6 w-36 animate-pulse rounded bg-[var(--gray-100)]" />
        <div className="h-11 animate-pulse rounded-md border border-border bg-surface" />
        <div className="h-11 animate-pulse rounded-md border border-border bg-surface" />
        <div className="h-11 w-32 animate-pulse rounded-md bg-[var(--gray-200)]" />
      </div>
    </AuthShell>
  );
}
