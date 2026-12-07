import { getSql } from "./db";
import { usableAdministrators } from "./accounts";
import { barangays } from "./data";
import { ordinances } from "./ordinances";
import { seedCategories } from "./config";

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
    await seedOrdinances();
    await seedCategories();
    return { seeded: true, counts: await getCounts() };
  }

  // A deployment seeded before the ordinance directory or the category list
  // existed gets the reference set on the next boot. Adding a table must not
  // require a reset, and the inserts are ON CONFLICT DO NOTHING so a rename or a
  // deactivation by an administrator survives.
  await seedOrdinances();
  await seedCategories();

  return { seeded: false, counts: await getCounts() };
}

/**
 * The reference ordinances, inserted once.
 *
 * Only inserts into an empty table. If the municipal office has already edited
 * an entry, re-running setup must not put the reference copy back over it — an
 * ordinance number is a legal fact, and a seed that overwrites it is worse than
 * no seed at all.
 */
async function seedOrdinances(): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM ordinances`) as [
    { count: number },
  ];
  if (count > 0) return;

  for (let i = 0; i < ordinances.length; i++) {
    const o = ordinances[i];
    await sql`
      INSERT INTO ordinances (
        id, number, title, category, enacting_body, barangay_id, date_enacted,
        effectivity_date, status, summary, penalties, legal_basis, enforcement,
        sort_order, updated_at
      ) VALUES (
        ${o.id}, ${o.number}, ${o.title}, ${o.category}, ${o.enactingBody},
        ${o.barangayId}, ${o.dateEnacted}, ${o.effectivityDate}, ${o.status},
        ${o.summary}, ${JSON.stringify(o.penalties)}::jsonb, ${o.legalBasis},
        ${o.enforcement}, ${i}, ${o.updatedAt}
      )
      ON CONFLICT (id) DO NOTHING`;
  }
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
    "ordinances",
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
