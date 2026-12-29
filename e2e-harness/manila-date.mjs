/**
 * Philippine date boundary checks for lib/manila-date.ts.
 *
 * The defects these pin down: a date-only value derived from a UTC ISO string
 * is yesterday's date between midnight and 08:00 in Lidlidda, and a zoneless
 * `datetime-local` value parsed with the device timezone moves a hearing for
 * anyone outside the Philippines. Both are timezone-of-the-machine bugs, so
 * every check passes explicit instants and is valid on any host timezone.
 *
 *   node e2e-harness/manila-date.mjs
 */
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";

const ROOT = new URL("..", import.meta.url).pathname;
const require = createRequire(`${ROOT}package.json`);

let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

// Transpile the shipped module with the project's own TypeScript so the
// assertions run against real code, not a copy.
const ts = require("typescript");
const source = readFileSync(`${ROOT}lib/manila-date.ts`, "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const tmpFile = `${ROOT}.manila-date-under-test.cjs`;
writeFileSync(tmpFile, outputText);
let lib;
try {
  lib = require(tmpFile);
} finally {
  rmSync(tmpFile, { force: true });
}
const {
  isValidDateOnly,
  manilaToday,
  manilaYear,
  manilaNaiveTimestamp,
  manilaDateOnlyOf,
  addDaysToDateOnly,
  parseManilaDateTime,
} = lib;

// --- manilaToday at the boundaries -----------------------------------------
// 16:00Z is midnight in Manila. Everything at/after it belongs to the NEXT
// UTC day's Philippine date.
check(
  "00:00 Manila on 2 Jan is still 1 Jan in UTC, and today says 2 Jan",
  manilaToday(new Date("2026-01-01T16:00:00Z")) === "2026-01-02"
);
check(
  "23:59 Manila on 1 Jan belongs to 1 Jan",
  manilaToday(new Date("2026-01-01T15:59:00Z")) === "2026-01-01"
);
check(
  "a month boundary at Manila midnight rolls into February",
  manilaToday(new Date("2026-01-31T16:30:00Z")) === "2026-02-01"
);
check(
  "a year boundary at Manila midnight rolls into the new year",
  manilaToday(new Date("2026-12-31T16:00:00Z")) === "2027-01-01" &&
    manilaYear(new Date("2026-12-31T16:00:00Z")) === 2027
);
check(
  "the last Manila minute of the year still belongs to the old year",
  manilaYear(new Date("2026-12-31T15:59:00Z")) === 2026
);
check(
  "midday Manila is the same day on every clock",
  manilaToday(new Date("2026-06-15T04:00:00Z")) === "2026-06-15"
);

// --- manilaNaiveTimestamp ---------------------------------------------------
check(
  "the naive stamp is Philippine wall-clock, not UTC clock fields",
  manilaNaiveTimestamp(new Date("2026-06-15T02:03:00Z")) === "2026-06-15 10:03"
);
check(
  "the naive stamp rolls the day at Manila midnight",
  manilaNaiveTimestamp(new Date("2026-06-15T16:05:00Z")) === "2026-06-16 00:05"
);

// --- parseManilaDateTime -----------------------------------------------------
check(
  "a toISOString() value with fractional seconds parses (the panel sends these)",
  parseManilaDateTime("2026-12-20T02:00:00.000Z")?.toISOString() === "2026-12-20T02:00:00.000Z"
);
check(
  "a zoneless value with fractional seconds is still Philippine time",
  parseManilaDateTime("2026-12-20T10:00:00.500")?.toISOString() === "2026-12-20T02:00:00.500Z"
);
const naive = parseManilaDateTime("2027-01-10T09:00");
const zoned = parseManilaDateTime("2027-01-10T09:00:00+08:00");
check(
  "a zoneless datetime-local value is read as Philippine time",
  naive?.toISOString() === "2027-01-10T01:00:00.000Z",
  `got ${naive?.toISOString()}`
);
check(
  "the zoneless and +08:00 spellings name the same instant",
  naive?.getTime() === zoned?.getTime()
);
check(
  "an explicitly zoned value keeps the instant it names",
  parseManilaDateTime("2027-01-10T01:00:00Z")?.getTime() === naive?.getTime()
);
check(
  "a space separator is accepted and stays Philippine time",
  parseManilaDateTime("2027-01-10 09:00")?.getTime() === naive?.getTime()
);
check(
  "a date-only value is Manila midnight, not UTC midnight",
  parseManilaDateTime("2027-01-10")?.toISOString() === "2027-01-09T16:00:00.000Z"
);
for (const bad of [
  "2027-02-30T09:00", // no such calendar day
  "2027-13-10T09:00", // no such month
  "2027-01-10T24:00", // no such hour
  "2027-01-10T09:60", // no such minute
  "next friday", // free text Date() would have accepted
  "",
  "2027/01/10 09:00",
]) {
  check(`refuses ${JSON.stringify(bad)}`, parseManilaDateTime(bad) === null);
}
check(
  "refuses non-strings rather than coercing them",
  parseManilaDateTime(1768000000000) === null && parseManilaDateTime(null) === null
);

// --- isValidDateOnly / addDaysToDateOnly ------------------------------------
check("2024-02-29 is a real day (leap year)", isValidDateOnly("2024-02-29") === true);
check("2026-02-29 is not a real day", isValidDateOnly("2026-02-29") === false);
check("whitespace-padded and non-string dates are refused", isValidDateOnly(" 2026-01-01") === false && isValidDateOnly(20260101) === false);
check(
  "day arithmetic crosses months and years as calendar facts",
  addDaysToDateOnly("2026-01-31", 1) === "2026-02-01" &&
    addDaysToDateOnly("2026-12-31", 1) === "2027-01-01" &&
    addDaysToDateOnly("2027-01-01", -1) === "2026-12-31" &&
    addDaysToDateOnly("2024-02-28", 1) === "2024-02-29"
);
check("day arithmetic refuses a non-day instead of guessing", addDaysToDateOnly("2026-02-30", 1) === "");

// --- manilaDateOnlyOf ---------------------------------------------------------
check(
  "a DATE-column Date at UTC midnight keeps its calendar day",
  manilaDateOnlyOf(new Date("2026-03-05T00:00:00Z")) === "2026-03-05"
);
check(
  "an instant after Manila midnight belongs to the next calendar day",
  manilaDateOnlyOf(new Date("2026-03-05T16:30:00Z")) === "2026-03-06"
);
check(
  "a date-only string is returned as-is, never shifted through an instant",
  manilaDateOnlyOf("2026-03-05") === "2026-03-05"
);
check(
  "a naive datetime string belongs to its wall-clock day",
  manilaDateOnlyOf("2026-03-05 00:30") === "2026-03-05"
);
check(
  "a zoned datetime string converts to its Manila day",
  manilaDateOnlyOf("2026-03-05T16:30:00Z") === "2026-03-06"
);
check(
  "missing and unrecognisable values stay empty",
  manilaDateOnlyOf(null) === "" && manilaDateOnlyOf(undefined) === "" && manilaDateOnlyOf("not a date") === ""
);

// --- Postgres's own timestamp spelling ---------------------------------------
// Postgres prints `timestamptz` as `2026-12-29 08:00:00+00` — a two-digit
// offset, no colon. A driver that passes that text through used to be refused
// outright, and the account-recovery queue is derived from exactly such a
// column: an unparseable value there read as "no pending requests" while the
// office had already been notified.
check(
  "a two-digit UTC offset parses to the same instant as Z",
  parseManilaDateTime("2026-12-29 08:00:00+00")?.getTime() ===
    parseManilaDateTime("2026-12-29T08:00:00Z")?.getTime()
);
const wallClock = (value) => {
  const parsed = parseManilaDateTime(value);
  return parsed ? manilaNaiveTimestamp(parsed) : "unparsed";
};
check(
  "a two-digit offset renders in Philippine wall-clock time",
  wallClock("2026-12-29 08:00:00+00") === "2026-12-29 16:00"
);
check(
  "a bare +08 offset is read as Manila time, not UTC",
  wallClock("2026-12-29 08:00:00+08") === "2026-12-29 08:00"
);
check(
  "fractional seconds survive a two-digit offset",
  parseManilaDateTime("2026-12-29 08:00:00.123+00")?.getTime() ===
    parseManilaDateTime("2026-12-29T08:00:00.123Z")?.getTime()
);
check(
  "an impossible offset is refused rather than rolled into a date",
  parseManilaDateTime("2026-12-29T08:00:00+99") === null &&
    parseManilaDateTime("2026-12-29T08:00:00+0860") === null
);

console.log(`\n${pass}/${pass + fail} manila-date checks passed`);
process.exit(fail === 0 ? 0 : 1);
