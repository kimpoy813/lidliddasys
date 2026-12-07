export default function ResidentLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <span className="sr-only">Loading your complaints</span>
      <div className="h-7 w-48 rounded-sm bg-tint-100 animate-pulse" />
      <div className="h-4 w-72 max-w-full rounded-sm bg-tint-100 animate-pulse" />
      <div className="h-[80px] rounded-sm border border-border bg-surface animate-pulse" />
      <div className="h-[260px] rounded-sm border border-border bg-surface animate-pulse" />
    </div>
  );
}