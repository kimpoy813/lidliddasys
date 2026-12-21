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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
// complaints.hearing_at is a legacy TEXT value written as Philippine
// wall-clock time, without a zone. Do not let the server timezone reinterpret
// it as UTC. New hearing rows use ISO timestamps and take the other branch.
const NAIVE_MANILA = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)$/;
const ZONED_MANILA = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:?\d{2})$/;

function validCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return true;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  // Date.UTC treats years 0–99 specially, so set the full year explicitly.
  const probe = new Date(0);
  probe.setUTCHours(0, 0, 0, 0);
  probe.setUTCFullYear(year, month - 1, day);
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

function parseHearingDate(value: string): Date | null {
  if (!value || !validCalendarDate(value.slice(0, 10))) return null;
  let normalized = value;
  if (DATE_ONLY.test(value)) {
    normalized = `${value}T00:00:00+08:00`;
  } else {
    const naive = value.match(NAIVE_MANILA);
    const zoned = value.match(ZONED_MANILA);
    if (naive) normalized = `${naive[1]}T${naive[2]}+08:00`;
    else if (zoned) normalized = `${zoned[1]}T${zoned[2]}${zoned[3]}`;
  }
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatHearingDate(iso: string): string {
  const date = parseHearingDate(iso);
  if (!date) return iso;
  const dateOnly = DATE_ONLY.test(iso);
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(!dateOnly
      ? { hour: "numeric" as const, minute: "2-digit" as const, hour12: true }
      : {}),
  }).format(date);
}

/** "9:00 AM" — the time alone, for a calendar cell. */
export function formatHearingTime(iso: string): string {
  const date = parseHearingDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Compact timeline label: "2027-01-10 11:00" in Philippine time.
 * Legacy naive values are already Manila wall-clock time; zoned values are
 * converted to Manila rather than displayed with their UTC clock fields.
 */
export function formatTimelineDate(value: string): string {
  const date = parseHearingDate(value);
  if (!date) return value;
  if (DATE_ONLY.test(value)) return value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour").replace("24", "00")}:${get("minute")}`;
}

/** "2027-01-19T09:00" in Philippine wall-clock, for a datetime-local input. */
export function manilaInputValue(iso: string): string {
  const date = parseHearingDate(iso);
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour").replace("24", "00")}:${get("minute")}`;
}

/** The date-only key in Philippine time: "2027-01-19". */
export function manilaDayKey(iso: string): string {
  const date = parseHearingDate(iso);
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
