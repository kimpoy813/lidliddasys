import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Neon PostgreSQL connection.
 *
 * Uses the serverless HTTP driver, which is the recommended approach for
 * Vercel/Next.js deployments. The connection string is read from
 * DATABASE_URL (or POSTGRES_URL as a fallback).
 */

let client: NeonQueryFunction<false, false> | null = null;

export function getConnectionString(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    undefined
  );
}

export function getSql(): NeonQueryFunction<false, false> | null {
  const connectionString = getConnectionString();
  if (!connectionString) return null;
  if (!client) {
    client = neon(connectionString);
  }
  return client;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getConnectionString());
}

const AVAILABILITY_OK_TTL_MS = 10_000;
const AVAILABILITY_FAIL_TTL_MS = 5_000;
const AVAILABILITY_TIMEOUT_MS = 3_000;

let availabilityInflight: Promise<boolean> | null = null;
let lastAvailability: { ok: boolean; at: number } | null = null;

/**
 * Returns true when the database is reachable. Used to decide whether to
 * serve live records or fall back to the in-memory reference dataset.
 *
 * Results are briefly cached and concurrent calls share the same in-flight
 * check so parallel repository reads do not fire redundant `SELECT 1` round
 * trips against Neon.
 */
export async function isDatabaseAvailable(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;

  if (lastAvailability) {
    const ttl = lastAvailability.ok ? AVAILABILITY_OK_TTL_MS : AVAILABILITY_FAIL_TTL_MS;
    if (Date.now() - lastAvailability.at < ttl) {
      return lastAvailability.ok;
    }
  }

  if (availabilityInflight) return availabilityInflight;

  availabilityInflight = (async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        sql`SELECT 1`,
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Database availability check timed out")),
            AVAILABILITY_TIMEOUT_MS
          );
        }),
      ]);
      lastAvailability = { ok: true, at: Date.now() };
      return true;
    } catch {
      lastAvailability = { ok: false, at: Date.now() };
      return false;
    } finally {
      if (timer) clearTimeout(timer);
      availabilityInflight = null;
    }
  })();

  return availabilityInflight;
}