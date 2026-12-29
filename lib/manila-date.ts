/**
 * Philippine calendar helpers — the one place "today" is decided.
 *
 * Two different kinds of value appear all over BaraAction and they must not be
 * derived the same way:
 *
 * - **Date-only values** (`YYYY-MM-DD`): a calendar day in Lidlidda — when a
 *   complaint was filed, when an ordinance takes effect, a Pangkat selection
 *   date. These are *calendar* facts. Deriving them from a UTC ISO string
 *   (`new Date().toISOString().slice(0, 10)`) names the wrong day between
 *   midnight and 08:00 Philippine time, because the UTC clock is still on
 *   yesterday. They come from {@link manilaToday} instead.
 * - **Instants**: a moment in time — a timeline entry, a hearing start, a
 *   `letter_generated_at`. Those stay ISO timestamps with a zone
 *   (`new Date().toISOString()`), and are *presented* in Asia/Manila when
 *   shown (see `lib/hearing-format.ts`). A date-only database value must
 *   never be turned into an instant and back, or the calendar day shifts.
 *
 * Naive timestamps stored as text (`audit_trail.timestamp`,
 * `notifications.date`) are wall-clock stamps with no zone. Readers here
 * already interpret those as Philippine wall-clock time, so writers must
 * store Philippine wall-clock time — {@link manilaNaiveTimestamp} — not the
 * UTC clock fields.
 *
 * Hearing input is the third case: a `datetime-local` value carries no zone
 * at all, and the interface promises Philippine time. Interpreting it with
 * the device's timezone (`new Date(when)`) silently moves the hearing for
 * anyone whose browser is set outside the Philippines. {@link parseManilaDateTime}
 * is the single conversion that pins a zoneless value to Asia/Manila.
 */

export const MANILA_TIME_ZONE = "Asia/Manila";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

function manilaParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const out: Record<string, string> = {};
  for (const part of parts) out[part.type] = part.value;
  // Some environments report midnight as hour "24"; the calendar day is the
  // same, but the wall-clock stamp must read 00.
  if (out.hour === "24") out.hour = "00";
  return out;
}

function daysInMonth(year: number, month: number): number {
  // UTC-plane arithmetic on a constructed date: the result is a pure
  // calendar fact, independent of any timezone.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** True only for a real calendar day in `YYYY-MM-DD` form (2026-02-29 is not). */
export function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = DATE_ONLY.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

/** Today's calendar date in the Philippines, `YYYY-MM-DD`. */
export function manilaToday(now: Date = new Date()): string {
  const p = manilaParts(now);
  return `${p.year}-${p.month}-${p.day}`;
}

/** The current Philippine calendar year (for report defaults). */
export function manilaYear(now: Date = new Date()): number {
  return Number(manilaParts(now).year);
}

/**
 * Philippine wall-clock stamp with no zone: `YYYY-MM-DD HH:mm`.
 * For the text timestamp columns whose readers already treat the value as
 * Manila time. Not a substitute for an ISO instant where one is stored.
 */
export function manilaNaiveTimestamp(now: Date = new Date()): string {
  const p = manilaParts(now);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

/**
 * The Philippine calendar day a stored value belongs to.
 *
 * - A `Date` from a DATE column (midnight on some clock plane) is read in
 *   Manila time, which lands on the same calendar day the column holds.
 * - A valid `YYYY-MM-DD` string is already a calendar day — returned as-is,
 *   never converted through an instant.
 * - A naive datetime string is Manila wall-clock, so its date part is the day.
 * - A zoned datetime string is an instant and converts to its Manila day.
 *
 * Returns "" for anything that is not a recognisable date, so callers keep
 * their existing empty-string behaviour for missing values.
 */
/**
 * Shift a `YYYY-MM` month key by whole calendar months (negative goes back).
 * Date-only strings are calendar facts, so this is pure field arithmetic —
 * no instants, no timezones. Returns "" for a malformed key.
 */
export function shiftMonthKey(monthKey: string, months: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match || !Number.isFinite(months)) return "";
  const total = Number(match[1]) * 12 + (Number(match[2]) - 1) + Math.trunc(months);
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

export function manilaDateOnlyOf(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    return manilaToday(value);
  }
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (isValidDateOnly(trimmed)) return trimmed;
  const parsed = parseManilaDateTime(trimmed);
  return parsed ? manilaToday(parsed) : "";
}

/**
 * Shift a date-only value by whole days using calendar arithmetic.
 * Returns "" when the input is not a real calendar day.
 */
export function addDaysToDateOnly(dateOnly: string, days: number): string {
  if (!isValidDateOnly(dateOnly) || !Number.isFinite(days)) return "";
  const match = DATE_ONLY.exec(dateOnly)!;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  const y = String(date.getUTCFullYear()).padStart(4, "0");
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// The zone group accepts a bare two-digit offset as well as `±HH:MM` and
// `±HHMM`. Postgres prints `timestamptz` as `2026-12-29 08:00:00+00`, and a
// driver that passes that text through hands the parser a two-digit offset.
// Refusing it made every stored instant unparseable, which is invisible until
// something reads a real row: the account-recovery queue on User Management is
// derived from exactly such a column, and an unparseable value there reads as
// "no pending requests" while the office has in fact been notified.
const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?(Z|[+-]\d{2}(?::?\d{2})?)?$/;

/**
 * Parse a hearing/report datetime as Philippine time.
 *
 * Accepts the shapes the UI and API clients actually send: a `datetime-local`
 * value (`2027-01-10T09:00`, no zone — interpreted as Asia/Manila whichever
 * device produced it), the same with seconds, a space separator, a date-only
 * value (Manila midnight), or an explicitly zoned ISO value (kept as the
 * instant it names). Anything else — free text, impossible calendar days,
 * `24:00`, a non-string — is refused with `null` rather than guessed at,
 * because `new Date("…")` happily accepts English phrases and rolls overflow
 * times into the next day.
 */
export function parseManilaDateTime(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const match = DATE_TIME.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi, s, frac, zone] = match;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const hour = h === undefined ? 0 : Number(h);
  const minute = mi === undefined ? 0 : Number(mi);
  const second = s === undefined ? 0 : Number(s);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;

  const pad = (n: number) => String(n).padStart(2, "0");
  // Fractional seconds are preserved: every Date#toISOString() value carries
  // them, and refusing ".000Z" would refuse the panel's own submissions.
  const wall = `${y}-${mo}-${d}T${pad(hour)}:${pad(minute)}:${pad(second)}${frac ?? ""}`;
  let iso: string;
  if (!zone) {
    // No zone named: the interface promises Philippine time.
    iso = `${wall}+08:00`;
  } else if (zone === "Z") {
    iso = `${wall}Z`;
  } else {
    // An offset is a real UTC displacement, so it has to be a real one. A bare
    // `+00` is Postgres's own spelling of UTC; `+99` is a typo that must not
    // become a date six days away.
    const offset = /^[+-](\d{2})(?::?(\d{2}))?$/.exec(zone);
    if (offset) {
      const offsetHours = Number(offset[1]);
      const offsetMinutes = Number(offset[2] ?? 0);
      if (offsetHours > 14 || offsetMinutes > 59) return null;
    }
    const normalized = /^[+-]\d{2}$/.test(zone)
      ? `${zone}:00`
      : /^[+-]\d{4}$/.test(zone)
        ? `${zone.slice(0, 3)}:${zone.slice(3)}`
        : zone;
    iso = `${wall}${normalized}`;
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}
