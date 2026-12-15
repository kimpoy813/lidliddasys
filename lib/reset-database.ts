import { randomUUID } from "node:crypto";
import { getSql } from "./db";
import { createSchema, dropSchema } from "./schema";
import { seedDatabase } from "./seed";
import { hashPassword } from "./password";

/**
 * Full reset of a working deployment.
 *
 * This is destructive and is deliberately kept in one place so its scope is
 * reviewable: every record table is dropped and rebuilt, the reference barangay
 * list is re-seeded from the bundled dataset, and exactly one Super
 * Administrator is created. Nothing else survives.
 *
 * It is not reachable from the UI. The only way in is the setup token, which
 * lives in the deployment's environment variables and is never shipped to the
 * browser.
 *
 * Note on history: `audit_trail` is dropped along with everything else. That is
 * the point of a reset — a fresh system should not carry the fingerprints of
 * the dataset it replaced — but it does mean this must not be run against a
 * deployment that holds records someone still needs.
 */

export interface ResetInput {
  name: string;
  email: string;
  password: string;
}

export interface ResetOutcome {
  ok: boolean;
  error?: string;
  userId?: string;
  counts?: Record<string, number>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lowercase, strip whitespace, and collapse internal runs of spaces. */
function normaliseName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export async function resetDatabase(input: ResetInput): Promise<ResetOutcome> {
  const sql = getSql();
  if (!sql) return { ok: false, error: "DATABASE_URL is not configured." };

  const name = normaliseName(input.name);
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!name) return { ok: false, error: "A full name is required." };
  if (!EMAIL.test(email)) return { ok: false, error: "A valid email address is required." };

  // Hash before dropping anything: if hashing fails, the old data is untouched.
  let hash: string;
  try {
    hash = await hashPassword(password);
  } catch (error) {
    return {
      ok: false,
      error: `Could not prepare the password: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    };
  }

  try {
    await dropSchema();
    await createSchema();
    await seedDatabase();

    const id = `usr-${randomUUID()}`;
    await sql`
      INSERT INTO users (id, name, email, role, password_hash, active)
      VALUES (${id}, ${name}, ${email}, 'super_admin', ${hash}, TRUE)
    `;

    const counts = (await sql`
      SELECT
        (SELECT COUNT(*)::int FROM complaints) AS complaints,
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM barangays) AS barangays,
        (SELECT COUNT(*)::int FROM ordinances) AS ordinances,
        (SELECT COUNT(*)::int FROM user_sessions) AS sessions,
        (SELECT COUNT(*)::int FROM audit_trail) AS audit_entries
    `) as Array<Record<string, number>>;

    return { ok: true, userId: id, counts: counts[0] };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Reset failed.",
    };
  }
}
