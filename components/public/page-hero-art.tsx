import {
  ArrowRight,
  BookOpenText,
  Check,
  CircleHelp,
  ClipboardCheck,
  FileText,
  MapPin,
  MessageCircle,
  Search,
  Smartphone,
} from "lucide-react";

/** Decorative artwork used to give each public menu page its own hero visual. */
export function ServiceHeroArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto h-[220px] w-full max-w-[360px] overflow-hidden rounded-lg border border-border-tint bg-tint-50 p-4 sm:h-[240px]"
    >
      <span className="absolute left-6 top-6 flex h-12 w-12 items-center justify-center rounded-lg bg-accent-600 text-white">
        <ClipboardCheck size={23} strokeWidth={2} />
      </span>
      <span className="absolute left-[calc(50%-22px)] top-7 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-accent-700">
        <Search size={21} strokeWidth={2} />
      </span>
      <span className="absolute right-6 top-6 flex h-12 w-12 items-center justify-center rounded-lg border border-border-tint bg-surface text-text-secondary">
        <MapPin size={22} strokeWidth={2} />
      </span>
      <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-tint-100 text-accent-700">
            <FileText size={18} strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-2.5 w-3/4 rounded-full bg-text-primary/70" />
            <span className="block h-2 w-1/2 rounded-full bg-tint-300" />
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-600 text-white">
            <ArrowRight size={16} strokeWidth={2} />
          </span>
        </div>
      </div>
    </div>
  );
}

export function HelpHeroArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto h-[220px] w-full max-w-[360px] overflow-hidden rounded-lg border border-border-tint bg-tint-50 p-4 sm:h-[240px]"
    >
      <span className="absolute left-6 top-6 flex h-12 w-12 items-center justify-center rounded-lg bg-accent-600 text-white">
        <CircleHelp size={24} strokeWidth={2} />
      </span>
      <div className="absolute right-5 top-6 w-[58%] rounded-lg border border-border bg-surface p-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-tint-100 text-accent-700">
            <MessageCircle size={15} strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 space-y-1.5">
            <span className="block h-2 w-4/5 rounded-full bg-text-primary/60" />
            <span className="block h-1.5 w-1/2 rounded-full bg-tint-300" />
          </span>
        </div>
      </div>
      <div className="absolute bottom-5 left-7 right-7 rounded-lg border border-border bg-surface p-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-tint-100 text-accent-700">
            <MessageCircle size={17} strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-2.5 w-2/3 rounded-full bg-text-primary/70" />
            <span className="block h-2 w-5/6 rounded-full bg-tint-300" />
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--success-50)] text-[var(--success-700)]">
            <Check size={15} strokeWidth={2} />
          </span>
        </div>
      </div>
    </div>
  );
}

export function OrdinanceHeroArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex h-[220px] w-full max-w-[360px] items-center justify-center overflow-hidden rounded-lg border border-border-tint bg-tint-50 p-4 sm:h-[240px]"
    >
      <div className="relative w-[72%] rounded-lg border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-tint-100 text-accent-700">
            <BookOpenText size={21} strokeWidth={2} />
          </span>
          <span className="flex-1 space-y-2">
            <span className="block h-2.5 w-4/5 rounded-full bg-text-primary/70" />
            <span className="block h-2 w-3/5 rounded-full bg-tint-300" />
          </span>
        </div>
        <span className="mt-4 block h-px w-full bg-border-tint" />
        <div className="mt-4 space-y-2.5">
          <span className="block h-2 w-full rounded-full bg-tint-200" />
          <span className="block h-2 w-5/6 rounded-full bg-tint-200" />
          <span className="block h-2 w-4/6 rounded-full bg-tint-200" />
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-md border border-border-tint bg-tint-50 px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface text-accent-700">
            <FileText size={15} strokeWidth={2} />
          </span>
          <span className="h-2 w-3/5 rounded-full bg-text-primary/50" />
        </div>
      </div>
      <span className="absolute bottom-6 right-6 flex h-11 w-11 items-center justify-center rounded-full border border-border-tint bg-surface text-accent-700 shadow-xs">
        <Check size={21} strokeWidth={2} />
      </span>
    </div>
  );
}

export function InstallHeroArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex h-[220px] w-full max-w-[360px] items-center justify-center overflow-hidden rounded-lg border border-border-tint bg-tint-50 p-4 sm:h-[240px]"
    >
      <div className="relative h-[188px] w-[108px] rounded-[24px] border-[3px] border-text-primary bg-surface p-2 shadow-xs">
        <span className="mx-auto block h-1.5 w-9 rounded-full bg-border-strong" />
        <span className="mx-auto mt-2 block h-1 w-1 rounded-full bg-border-strong" />
        <div className="mt-4 rounded-md border border-border-tint bg-tint-50 p-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-600 text-white">
            <Smartphone size={19} strokeWidth={2} />
          </span>
          <span className="mt-2 block h-2 w-4/5 rounded-full bg-text-primary/65" />
          <span className="mt-1.5 block h-1.5 w-3/5 rounded-full bg-tint-300" />
        </div>
        <span className="mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-md bg-tint-100 text-accent-700">
          <ArrowRight size={15} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
