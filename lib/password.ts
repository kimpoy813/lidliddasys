import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/** Typed explicitly: the promisified overload set is ambiguous on 4 arguments. */
const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number }
) => Promise<Buffer>;

/**
 * Password hashing.
 *
 * scrypt is built into Node, so there is no dependency to vet or keep patched.
 * Each password gets its own 16-byte salt and the parameters are stored
 * alongside the hash, so they can be raised later without invalidating
 * existing accounts.
 *
 * Format: scrypt$N$r$p$<salt-hex>$<hash-hex>
 */
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

export function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return derive(password, salt, N, R, P).then(
    (hash) => `scrypt$${N}$${R}$${P}$${salt.toString("hex")}$${hash.toString("hex")}`
  );
}

async function derive(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number
): Promise<Buffer> {
  return await scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, {
    N: n,
    r,
    p,
    maxmem: 128 * n * r * 2,
  });
}

/**
 * Verifies a password against a stored hash. Returns false rather than throwing
 * on a malformed or truncated hash, so a corrupted row fails closed.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [scheme, n, r, p, saltHex, hashHex] = stored.split("$");
    if (scheme !== "scrypt") return false;
    const expected = Buffer.from(hashHex, "hex");
    if (expected.length === 0) return false;
    const actual = await derive(password, Buffer.from(saltHex, "hex"), Number(n), Number(r), Number(p));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** Minimum policy, stated once so the API and the forms cannot drift apart. */
export const PASSWORD_MIN_LENGTH = 10;

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (/^\s|\s$/.test(password)) {
    return "The password cannot start or end with a space.";
  }
  if (/^(.)\1+$/.test(password)) {
    return "Choose something less repetitive.";
  }
  if (/^(password|123456|qwerty|letmein|admin)/i.test(password)) {
    return "That password is too easy to guess.";
  }
  return null;
}
