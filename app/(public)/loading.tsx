import { LocalizedText } from "@/components/i18n/language-provider";
/**
 * Public pages are mostly static, but the ones that read the register (/track,
 * the homepage counters) can wait on the database. A shaped placeholder keeps
 * the layout from jumping when the real content lands.
 */
export default function PublicLoading() {
  return (
    <div
      className="mx-auto max-w-[1200px] space-y-5 px-5 py-14 sm:px-8"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only"><LocalizedText>Loading page</LocalizedText></span>
      <div className="h-3 w-40 rounded bg-[#F2F4F7] animate-pulse" />
      <div className="h-9 w-[420px] max-w-full rounded-md bg-[#E4E7EC] animate-pulse" />
      <div className="h-4 w-[560px] max-w-full rounded bg-[#F2F4F7] animate-pulse" />
      <div className="h-[180px] rounded-lg border border-border-tint bg-tint-25 animate-pulse" />
    </div>
  );
}
