/**
 * Tracking-number format rules, with no Node dependencies.
 *
 * Split out from `lib/tracking.ts` because generating a number needs
 * `node:crypto`, while comparing and validating one must run in the browser —
 * the admin delete dialog checks what was typed against the record before it
 * posts. Importing the generator there dragged `node:crypto` into the client
 * bundle and broke the build; this module has nothing to pull in.
 */

/** No O, 0, I, or 1. Exactly 32 symbols, so each character carries 5 bits. */
export const TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** `BA-XXXX-XXXX` — the shape every other module validates against. */
export const TRACKING_PATTERN = /^BA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

/** Characters per hyphen-separated group in the current format. */
const GROUP_LENGTH = 4;

export function isValidTrackingNumber(value: string): boolean {
  return TRACKING_PATTERN.test(value.trim().toUpperCase());
}

/**
 * Numbers issued before the CSPRNG format.
 *
 * Records created by the early seed carry `BA-2026-0001` — a year prefix and a
 * zero-padded sequence. That is a guessable identifier, which is why new numbers
 * are random, but the old ones are still live records that residents hold on
 * paper. Nothing may treat them as "not a tracking number" just because they
 * predate the current alphabet: that turned a real complaint into an
 * unlookupable one.
 *
 * Deliberately permissive about the sequence part — `BA-2026-0001` and
 * `BA-2026-0001-X` both exist in older data — while still bounded, so this can
 * never accept free text.
 */
export const LEGACY_TRACKING_PATTERN = /^BA-\d{4}-\d{4}(?:-[A-Z0-9]{1,8})?$/;

/** Any number this system has ever issued, current or legacy. */
export function isValidAnyTrackingNumber(value: string): boolean {
  const upper = value.trim().toUpperCase();
  return TRACKING_PATTERN.test(upper) || LEGACY_TRACKING_PATTERN.test(upper);
}

/**
 * Loose comparison key for a tracking number.
 *
 * Case, spaces and dashes are presentation, not identity, so all of them are
 * stripped before comparing: `BA-7K9M-X4R2`, `ba7k9mx4r2` and `BA 7K9M X4R2`
 * are the same record.
 *
 * This is safe because the mapping is injective. A current number is always
 * `BA` + eight alphabet characters, and a legacy number is `BA` + eight digits
 * with an optional suffix, so no two distinct issued numbers can collapse onto
 * the same key.
 */
export function trackingKey(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Normalises user input: trims, uppercases, and accepts a missing dash pair. */
export function normalizeTrackingNumber(value: string): string {
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, "");
  // Accept "BA7K9MX4R2" and "BA-7K9MX4R2" as well as the canonical form, so a
  // resident who retypes the number without dashes is not turned away.
  const stripped = cleaned.startsWith("BA-") ? cleaned.slice(3) : cleaned.replace(/^BA/, "");
  const body = stripped.replace(/-/g, "");
  // A legacy number is already canonical in its own shape. Re-grouping it would
  // turn `BA-2026-0001` into `BA-2026-0001` by luck but drop any suffix, so it
  // is returned untouched.
  if (LEGACY_TRACKING_PATTERN.test(cleaned)) return cleaned;
  if (body.length !== GROUP_LENGTH * 2) return cleaned;
  return `BA-${body.slice(0, GROUP_LENGTH)}-${body.slice(GROUP_LENGTH)}`;
}

