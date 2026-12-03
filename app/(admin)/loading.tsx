export default function AdminLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <span className="sr-only">Loading workspace records</span>
      <div className="h-7 w-56  bg-[#E7EBF0] animate-pulse" />
      <div className="h-4 w-80 max-w-full  bg-[#EDF0F4] animate-pulse" />
      <div className="h-[88px]  border border-border bg-surface animate-pulse" />
      <div className="h-[320px]  border border-border bg-surface animate-pulse" />
    </div>
  );
}