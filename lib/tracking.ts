import { randomInt } from "node:crypto";
import { TRACKING_ALPHABET } from "./tracking-format";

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
 *
 * The format rules live in `./tracking-format`, which has no Node imports so
 * the browser can use them. This file adds the part that needs `node:crypto`.
 */

// The format rules, re-exported so a caller that already imports this module
// keeps working. Anything that runs in the browser must import
// `@/lib/tracking-format` directly — importing this file drags in node:crypto.
export {
  TRACKING_ALPHABET,
  TRACKING_PATTERN,
  LEGACY_TRACKING_PATTERN,
  isValidAnyTrackingNumber,
  isValidTrackingNumber,
  normalizeTrackingNumber,
  trackingKey,
} from "./tracking-format";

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
