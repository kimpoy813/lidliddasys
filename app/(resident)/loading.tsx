import { LocalizedText } from "@/components/i18n/language-provider";
export default function ResidentLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <span className="sr-only"><LocalizedText>Loading your complaints</LocalizedText></span>
      <div className="h-7 w-48 rounded-md bg-[var(--gray-100)] animate-pulse" />
      <div className="h-4 w-72 max-w-full rounded-md bg-[var(--gray-200)] animate-pulse" />
      <div className="h-[80px] rounded-md border border-border bg-surface animate-pulse" />
      <div className="h-[260px] rounded-md border border-border bg-surface animate-pulse" />
    </div>
  );
}