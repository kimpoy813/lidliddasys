import { Clock3 } from "lucide-react";
import type { TimelineEntry } from "@/lib/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { LocalizedText } from "@/components/i18n/language-provider";
import { formatTimelineDate } from "@/lib/hearing-format";

/**
 * The case history, newest last.
 *
 * Both case pages drew this list themselves, in two slightly different shapes:
 * the resident page marked the last entry with an 11px disc and the staff page
 * with the same disc at a different offset, and only the staff page printed who
 * made the change. Reading the same record from two roles gave two pictures of
 * it. This is the one list, and the actor is optional because a resident does
 * not need to know which clerk typed a status — but a colleague does.
 */
export function ComplaintTimeline({
  entries,
  showActor = false,
  emptyLabel = "No history has been recorded for this complaint yet.",
}: {
  entries: TimelineEntry[];
  /** Staff pages name the person and role behind each change. */
  showActor?: boolean;
  emptyLabel?: string;
}) {
  if (entries.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border-strong px-4 py-5 text-center text-[13.5px] text-text-muted">
        <LocalizedText>{emptyLabel}</LocalizedText>
      </p>
    );
  }

  return (
    <ol className="relative">
      {entries.map((entry, index) => {
        const latest = index === entries.length - 1;
        return (
          <li key={entry.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!latest && (
              <span
                className="absolute left-[5.5px] top-4 bottom-0 w-px bg-border"
                aria-hidden="true"
              />
            )}
            <span
              className={`relative mt-[3px] h-[12px] w-[12px] shrink-0 rounded-full border-2 ${
                latest
                  ? "border-brand-blue bg-brand-blue"
                  : "border-[var(--gray-300)] bg-surface"
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-[13.5px] font-semibold leading-snug text-text-primary">
                  {entry.title}
                </p>
                <StatusBadge status={entry.status} />
                {latest && (
                  <span className="rounded-sm bg-tint-100 px-1.5 py-0.5 text-[11px] font-medium text-accent-700">
                    <LocalizedText>Latest</LocalizedText>
                  </span>
                )}
              </div>
              {entry.description && (
                <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                  {entry.description}
                </p>
              )}
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-text-muted">
                <span className="tnum">{formatTimelineDate(entry.date)}</span>
                {showActor && entry.actor && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {entry.actor}
                      {entry.actorRole ? (
                        <LocalizedText message=" ({role})" values={{ role: entry.actorRole }} />
                      ) : null}
                    </span>
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** The quiet caption that sits above a timeline in a record block. */
export function TimelineCaption({ showActor = false }: { showActor?: boolean }) {
  return (
    <p className="flex items-center gap-1.5 text-[12.5px] text-text-muted">
      <Clock3 size={13} aria-hidden="true" />
      {showActor ? (
        <LocalizedText>Status changes and recorded actions, oldest first</LocalizedText>
      ) : (
        <LocalizedText>Status changes and actions taken on your complaint, oldest first</LocalizedText>
      )}
    </p>
  );
}
