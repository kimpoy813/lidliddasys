import { getSql } from "./db";
import { usableAdministrators } from "./accounts";
import { barangays } from "./data";

/**
 * Reference-data seed.
 *
 * Only the barangay list is seeded. That list is real municipal reference data
 * — the twelve barangays of Lidlidda, Ilocos Sur — and the system cannot accept
 * a complaint without it.
 *
 * Everything else starts empty: no sample complaints, no sample accounts, no
 * invented personnel or audit rows. A real deployment begins at record zero and
 * the first administrator is created through /setup, so no default password
 * ever exists in the database or in this file.
 *
 * Idempotent: inserts only what is missing, safe to run on every boot.
 */
export async function seedDatabase(): Promise<{
  seeded: boolean;
  counts: Record<string, number>;
}> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");

  const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM barangays`) as [
    { count: number },
  ];

  if (count === 0) {
    for (const b of barangays) {
      await sql`
        INSERT INTO barangays (id, name, district, captain, contact, address, active, population)
        VALUES (${b.id}, ${b.name}, ${b.district}, ${b.captain}, ${b.contact}, ${b.address}, ${b.active}, ${b.population})
        ON CONFLICT (id) DO NOTHING`;
    }
    return { seeded: true, counts: await getCounts() };
  }

  return { seeded: false, counts: await getCounts() };
}

/**
 * True once at least one administrator can actually sign in.
 *
 * Uses the shared definition: a staff role without a password hash is a row,
 * not an administrator, and counting it would block first-run setup.
 */
export async function hasAdministrator(): Promise<boolean> {
  return (await usableAdministrators()) > 0;
}

async function getCounts(): Promise<Record<string, number>> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  const tables = [
    "barangays",
    "personnel",
    "users",
    "complaints",
    "attachments",
    "actions_taken",
    "timeline_entries",
    "notifications",
    "audit_trail",
    "user_sessions",
  ];
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const rows = (await sql.query(`SELECT COUNT(*)::int AS count FROM ${table}`)) as [
      { count: number },
    ];
    counts[table] = rows[0].count;
  }
  return counts;
}
