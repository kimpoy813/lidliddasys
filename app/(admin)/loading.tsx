export default function AdminLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <span className="sr-only">Loading workspace records</span>
      <div className="h-7 w-56 rounded-md bg-[#E7EBF0] animate-pulse" />
      <div className="h-4 w-80 max-w-full rounded-md bg-[#EDF0F4] animate-pulse" />
      <div className="h-[88px] rounded-lg border border-border bg-surface animate-pulse" />
      <div className="h-[320px] rounded-lg border border-border bg-surface animate-pulse" />
    </div>
  );
}