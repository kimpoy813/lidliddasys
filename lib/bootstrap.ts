import { getSql } from "./db";
import { createSchema } from "./schema";
import { seedDatabase } from "./seed";

/**
 * Lazy database bootstrap.
 *
 * On the first successful connection to Neon, verifies that the schema
 * exists and seeds reference records if the tables are empty. Runs once per
 * server instance and is safe to call repeatedly (schema creation is
 * idempotent and seeding only inserts into empty tables).
 */
let bootstrapPromise: Promise<boolean> | null = null;

export async function ensureDatabaseReady(): Promise<boolean> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const sql = getSql();
      if (!sql) return false;
      try {
        const rows = (await sql`
          SELECT COUNT(*)::int AS count
          FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'complaints'
        `) as Array<{ count: number }>;

        if (rows[0].count === 0) {
          await createSchema();
          await seedDatabase();
        } else {
          const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM complaints`) as [
            { count: number },
          ];
          if (count === 0) await seedDatabase();
        }
        return true;
      } catch (error) {
        console.error("Database bootstrap failed:", error);
        return false;
      }
    })();
  }
  return bootstrapPromise;
}