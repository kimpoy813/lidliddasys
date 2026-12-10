import { LocalizedText } from "@/components/i18n/language-provider";
export default function AdminLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <span className="sr-only"><LocalizedText>Loading workspace records</LocalizedText></span>
      <div className="h-7 w-56 rounded-md bg-[var(--gray-100)] animate-pulse" />
      <div className="h-4 w-80 max-w-full rounded-md bg-[var(--gray-200)] animate-pulse" />
      <div className="h-[88px] rounded-md border border-border bg-surface animate-pulse" />
      <div className="h-[320px] rounded-md border border-border bg-surface animate-pulse" />
    </div>
  );
}