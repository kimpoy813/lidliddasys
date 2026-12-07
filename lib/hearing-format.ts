/**
 * Hearing date formatting, shared by the server pages and the client panel.
 *
 * It lives on its own rather than inside hearing-panel.tsx because that module
 * is a client component: a server page that imported the formatter from it got a
 * build that compiled and then failed at render time with "Attempted to call
 * formatHearingDate() from the server but it is on the client".
 *
 * Always Philippine time. The municipality has one timezone and a hearing notice
 * that shows a different hour from the one the office keeps is a reason for a
 * party to miss it.
 */

export function formatHearingDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** "9:00 AM" — the time alone, for a calendar cell. */
export function formatHearingTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** "2027-01-19T09:00" in Philippine wall-clock, for a datetime-local input. */
export function manilaInputValue(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour").replace("24", "00")}:${get("minute")}`;
}

/** The date-only key in Philippine time: "2027-01-19". */
export function manilaDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
