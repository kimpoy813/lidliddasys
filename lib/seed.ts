import { getSql } from "./db";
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

/** True once at least one administrator account exists. */
export async function hasAdministrator(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  try {
    const rows = (await sql`
      SELECT COUNT(*)::int AS count FROM users
      WHERE role IN ('super_admin', 'barangay_admin') AND active = TRUE
    `) as Array<{ count: number }>;
    return (rows[0]?.count ?? 0) > 0;
  } catch {
    return false;
  }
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
