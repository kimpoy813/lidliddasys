/**
 * Hearing date contract checks. Compile the standalone formatter first:
 *   ./node_modules/.bin/tsc lib/hearing-format.ts --outDir /tmp/hearing-format-build \
 *     --module commonjs --target es2022 --moduleResolution node --skipLibCheck
 *   node e2e-harness/hearing-format.mjs
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const format = require("/tmp/hearing-format-build/hearing-format.js");
let passed = 0;
function check(label, fn) {
  try { fn(); passed++; console.log(`PASS  ${label}`); }
  catch (error) { console.error(`FAIL  ${label}\n`, error); process.exitCode = 1; }
}

check("ISO instants and legacy wall-clock values use Manila time", () => {
  const expected = "Sun, January 10, 2027 at 11:00 AM";
  assert.equal(format.formatHearingDate("2027-01-10T11:00:00+08:00"), expected);
  assert.equal(format.formatHearingDate("2027-01-10T03:00:00.000Z"), expected);
  assert.equal(format.formatHearingDate("2027-01-10 11:00"), expected);
  assert.equal(format.formatHearingDate("2027-01-10T11:00"), expected);
  assert.equal(format.formatTimelineDate("2027-01-10T03:00:00.000Z"), "2027-01-10 11:00");
  assert.equal(format.formatTimelineDate("2027-01-10 11:00"), "2027-01-10 11:00");
});
check("date-only values do not acquire a fabricated midnight time", () => {
  assert.equal(format.formatHearingDate("2027-01-10"), "Sun, January 10, 2027");
});
check("calendar keys and datetime-local values stay in Philippine time", () => {
  assert.equal(format.manilaDayKey("2027-01-09T17:00:00Z"), "2027-01-10");
  assert.equal(format.manilaInputValue("2027-01-10 11:00"), "2027-01-10T11:00");
  assert.equal(format.manilaInputValue("2027-01-10T03:00:00Z"), "2027-01-10T11:00");
});
check("invalid values fail closed without throwing", () => {
  assert.equal(format.formatHearingDate("not-a-date"), "not-a-date");
  assert.equal(format.manilaDayKey("not-a-date"), "");
  assert.equal(format.manilaInputValue("not-a-date"), "");
  assert.equal(format.formatHearingDate("2027-02-30"), "2027-02-30");
  assert.equal(format.manilaDayKey("2027-02-30"), "");
});
console.log(`${passed} hearing date checks passed`);
