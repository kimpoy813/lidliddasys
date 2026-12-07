import { randomInt } from "node:crypto";

/**
 * Complaint tracking numbers.
 *
 * Format: `BA-XXXX-XXXX` — e.g. `BA-7K9M-X4R2`.
 *
 * The number is simultaneously the complaint's public identifier and its
 * lookup secret, so it must be unguessable. Three properties matter:
 *
 * 1. **Random, from a CSPRNG.** `randomInt` is the crypto module's unbiased
 *    generator; `Math.random()` is seeded predictably and must never be used
 *    for a value that controls access.
 * 2. **An unambiguous alphabet.** `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` omits
 *    O/0 and I/1, so a number read aloud over the phone or copied from a
 *    printed acknowledgment cannot be mistyped into a different complaint.
 * 3. **Never derived from anything.** No sequence, timestamp, barangay code,
 *    or database id — the spec forbids it, and any of those would let one
 *    valid number predict the next.
 *
 * Eight characters from this 32-symbol alphabet is 32^8 ≈ 1.1 × 10^12
 * possibilities. Collisions are still checked against the database and the
 * number is regenerated, because "extremely unlikely" is not "impossible" and
 * a duplicate would be a silent cross-barangay disclosure.
 */

/** No O, 0, I, or 1. Exactly 32 symbols, so each character carries 5 bits. */
export const TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** `BA-XXXX-XXXX` — the shape every other module validates against. */
export const TRACKING_PATTERN = /^BA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const GROUP_LENGTH = 4;

function randomGroup(): string {
  let group = "";
  for (let i = 0; i < GROUP_LENGTH; i++) {
    group += TRACKING_ALPHABET[randomInt(TRACKING_ALPHABET.length)];
  }
  return group;
}

/** A fresh number. Uniqueness is the caller's job — see `allocateTrackingNumber`. */
export function generateTrackingNumber(): string {
  return `BA-${randomGroup()}-${randomGroup()}`;
}

export function isValidTrackingNumber(value: string): boolean {
  return TRACKING_PATTERN.test(value.trim().toUpperCase());
}

/** Normalises user input: trims, uppercases, and accepts a missing dash pair. */
export function normalizeTrackingNumber(value: string): string {
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, "");
  // Accept "BA7K9MX4R2" and "BA-7K9MX4R2" as well as the canonical form, so a
  // resident who retypes the number without dashes is not turned away.
  const stripped = cleaned.startsWith("BA-") ? cleaned.slice(3) : cleaned.replace(/^BA/, "");
  const body = stripped.replace(/-/g, "");
  if (body.length !== GROUP_LENGTH * 2) return cleaned;
  return `BA-${body.slice(0, GROUP_LENGTH)}-${body.slice(GROUP_LENGTH)}`;
}

/**
 * Allocates a number that is not already in the `complaints` table.
 *
 * The database unique index is the real guarantee; this loop just avoids
 * showing the user a constraint violation. Ten attempts against a 10^12 space
 * means a failure here indicates something is wrong (e.g. a corrupted table),
 * not bad luck, so it throws rather than retrying forever.
 */
export async function allocateTrackingNumber(
  exists: (candidate: string) => Promise<boolean>,
  attempts = 10
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const candidate = generateTrackingNumber();
    if (!(await exists(candidate))) return candidate;
  }
  throw new Error("Could not allocate a unique tracking number.");
}
