import { getSql } from "./db";
import {
  createSchema,
  missingColumns,
  schemaStatements,
  SchemaUpgradeError,
} from "./schema";
import { seedDatabase } from "./seed";

/**
 * Lazy database bootstrap.
 *
 * On the first successful connection to Neon, verifies that the schema is
 * current and reconciles reference records. Safe to call repeatedly: schema
 * statements are idempotent and reference reconciliation preserves existing
 * record rows and administrator office details.
 *
 * Two things here were wrong, and together they turned a routine release into a
 * silent data loss:
 *
 *   1. An existing `complaints` table was taken as proof that the schema was
 *      current. It is not: a table created by an earlier release keeps its old
 *      columns, so the complaint insert named columns that did not exist and
 *      every filing was rejected. The check is now per column — see
 *      `missingColumns()` — and a stale table is upgraded in place.
 *
 *   2. A failed attempt was cached forever. One unreachable moment at boot — a
 *      connection reset, a cold Neon compute — made every later request on that
 *      server instance report "no database" until it was recycled, which looks
 *      exactly like data being lost. A failure is now remembered only for a
 *      short pause and then retried; success is remembered indefinitely, and a
 *      second caller shares the attempt already in flight rather than piling on.
 */
const RETRY_AFTER_MS = 10_000;

let inflight: Promise<boolean> | null = null;
let lastAttempt: { ok: boolean; at: number } | null = null;

/**
 * Why the last upgrade attempt failed, when it failed for a reason that the
 * column list cannot express.
 *
 * A migration statement that errors on this database (an unsupported type, a
 * lock timeout, a permission the role does not have) leaves the same column
 * missing as a deployment that has simply not been upgraded yet — and the
 * upgrade will never succeed by being run again. Reporting only "missing
 * complaints.landmark" sends the reader to retry forever. The health and setup
 * responses therefore name the statement and the driver's own message.
 */
let lastUpgradeFailure: { statement: string; message: string } | null = null;
export function schemaUpgradeFailure(): { statement: string; message: string } | null {
  return lastUpgradeFailure;
}

async function runBootstrap(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;

  try {
    const [{ count }] = (await sql`
      SELECT COUNT(*)::int AS count
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'complaints'
    `) as [{ count: number }];

    if (count === 0) {
      await createSchema();
      await seedDatabase();
      return true;
    }

    // The tables exist. That says nothing about their columns, so ask.
    if ((await missingColumns()).length > 0) {
      await createSchema();
    }

    // Seeding is not limited to an empty complaints table. An existing deployment
    // must receive newly supplied reference barangays and populations too; the
    // seed itself is non-destructive and leaves record foreign keys untouched.
    await seedDatabase();

    return true;
  } catch (error) {
    // An upgrade statement that failed is remembered separately: the missing
    // column is the symptom, the statement is the cause.
    lastUpgradeFailure = {
      statement:
        error instanceof SchemaUpgradeError ? error.statement : "database upgrade",
      message: error instanceof Error ? error.message : String(error),
    };
    console.error("Database bootstrap failed:", error);
    return false;
  }
}

export async function ensureDatabaseReady(): Promise<boolean> {
  if (lastAttempt?.ok) return true;
  if (inflight) return inflight;
  if (lastAttempt && Date.now() - lastAttempt.at < RETRY_AFTER_MS) return false;

  inflight = runBootstrap().then(
    (ok) => {
      lastAttempt = { ok, at: Date.now() };
      inflight = null;
      return ok;
    },
    (error) => {
      console.error("Database bootstrap threw:", error);
      lastAttempt = { ok: false, at: Date.now() };
      inflight = null;
      return false;
    }
  );
  return inflight;
}

/** Forgets the last result, so the next call re-checks. Used by setup. */
export function resetBootstrapCheck(): void {
  inflight = null;
  lastAttempt = null;
  lastUpgradeFailure = null;
}

/** Statement count, for the setup report. */
export const schemaStatementCount = schemaStatements.length;
