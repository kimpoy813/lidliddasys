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

/**
 * Returns true when the database is reachable. Used to decide whether to
 * serve live records or fall back to the in-memory reference dataset.
 */
export async function isDatabaseAvailable(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  try {
    await sql`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}