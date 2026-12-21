import type { TimelineEntry } from "@/lib/types";

/** KP working notes are staff-only, even when their complaint status is public. */
export function isKpTimelineEntry(
  entry: Pick<TimelineEntry, "title" | "description"> & { actorRole?: string; staffOnly?: boolean }
): boolean {
  if (entry.staffOnly) return true;
  const text = `${entry.title}\n${entry.description}`;
  // Hearing writes also carry an explicit role marker. This covers a linked
  // hearing whose free-text purpose does not happen to contain "KP" or "IDR".
  const staffOnlyRole = /(?:^|\s)(?:KP|IDR)(?:\s|Staff|$)/i.test(entry.actorRole ?? "");
  return staffOnlyRole || /(?:^|\s)(?:KP|IDR)(?:\s|:|$)|Barangay Case No\.|Katarungang Pambarangay|Indigenous Dispute Resolution|Pangkat/i.test(text);
}

/** Residents receive the ordinary complaint/hearing history, never KP work notes. */
export function residentSafeTimeline(entries: TimelineEntry[]): TimelineEntry[] {
  return entries.filter((entry) => !isKpTimelineEntry(entry));
}
