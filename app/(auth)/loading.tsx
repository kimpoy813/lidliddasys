import { LocalizedText } from "@/components/i18n/language-provider";
/**
 * Auth routes render a two-column shell. The placeholder mirrors that shape so
 * the seal panel does not flash in after the form.
 */
export default function AuthLoading() {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-[1000px] items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-2">
      <div className="hidden space-y-4 lg:block" aria-hidden="true">
        <div className="h-14 w-14 rounded-full bg-[var(--gray-100)] animate-pulse" />
        <div className="h-8 w-[280px] rounded-md bg-[var(--gray-200)] animate-pulse" />
        <div className="h-4 w-[320px] rounded bg-[var(--gray-100)] animate-pulse" />
      </div>
      <div className="space-y-4" role="status" aria-live="polite">
        <span className="sr-only"><LocalizedText>Loading form</LocalizedText></span>
        <div className="h-6 w-36 rounded bg-[var(--gray-100)] animate-pulse" />
        <div className="h-11 rounded-md border border-border bg-surface animate-pulse" />
        <div className="h-11 rounded-md border border-border bg-surface animate-pulse" />
        <div className="h-10 w-32 rounded-md bg-[var(--gray-200)] animate-pulse" />
      </div>
    </div>
  );
}
