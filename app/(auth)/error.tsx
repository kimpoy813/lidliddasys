"use client";

/**
 * Auth routes fail in a specific way worth naming: the database is usually
 * unreachable, so signing in is impossible. The panel says so rather than
 * leaving someone retyping a correct password.
 */
export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-[460px] px-5 py-16">
      <div className="rise rounded-lg border border-border bg-surface p-6 shadow-xs">
        <p className="section-mark">Sign-in unavailable</p>
        <h1 className="mt-3 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-text-primary">
          Accounts cannot be checked right now
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-text-secondary">
          The account service did not respond. Your password is fine — this is a
          connection problem on our side, and retrying usually clears it.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-[13.5px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover"
        >
          Try again
        </button>
        <p className="mt-5 border-t border-border-tint pt-3 text-[12.5px] text-text-muted">
          Still stuck? Call the Municipal Office at{" "}
          <a href="tel:+63776330100" className="tnum font-medium text-brand-blue hover:underline">
            (077) 633-0100
          </a>
          .
        </p>
        {error.digest && (
          <p className="mt-2 text-[11.5px] text-text-faint">
            Reference: <span className="tnum">{error.digest}</span>
          </p>
        )}
      </div>
    </div>
  );
}
