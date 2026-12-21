import { getSql } from "./db";
import { usableAdministrators } from "./accounts";
import { barangays } from "./data";
import { currentOrdinances } from "./ordinances";
import { seedCategories } from "./config";

/**
 * The old reference IDs are retained here solely so an existing database can
 * be reconciled without deleting rows referenced by historical records.
 * Poblacion is not mapped to Poblacion Norte or Poblacion Sur: they are
 * separate new barangays, not renames.
 */
export const retiredBarangayIds: string[] = [
  "brgy-poblacion",
  "brgy-santo-tomas",
  "brgy-carasi",
  "brgy-luquip",
  "brgy-mameltac",
  "brgy-namatting",
  "brgy-angad",
];

/**
 * Reconcile the reference directory without touching any record foreign keys.
 *
 * Missing canonical rows are inserted with their bundled reference values. On
 * conflict the supplied population is corrected and exact `Not recorded`
 * placeholders are backfilled from that reference; customized office details
 * and an administrator's active/inactive choice survive. The seven omitted rows
 * from the former reference set are deactivated, not deleted, so complaints and
 * ordinances that still point to them remain intact. The operation is idempotent
 * and can be retried after an interrupted upgrade.
 */
export async function reconcileBarangays(): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");

  // Neon's HTTP driver cannot keep a transaction open across round trips.
  // One data-modifying statement is atomic in both Neon and PostgreSQL: either
  // every canonical row and retirement is applied, or none is. The JSON values
  // remain parameters; no reference text is interpolated into the SQL.
  const referenceRows = JSON.stringify(barangays);
  await sql`
    WITH supplied AS (
      SELECT * FROM jsonb_to_recordset(${referenceRows}::jsonb) AS reference(
        id text, name text, district text, captain text, contact text,
        address text, active boolean, population integer
      )
    ), upserted AS (
      INSERT INTO barangays (id, name, district, captain, contact, address, active, population)
      SELECT id, name, district, captain, contact, address, active, population FROM supplied
      ON CONFLICT (id) DO UPDATE SET
        population = EXCLUDED.population,
        district = CASE
          WHEN barangays.district = 'Not recorded' THEN EXCLUDED.district
          ELSE barangays.district
        END,
        captain = CASE
          WHEN barangays.captain = 'Not recorded' THEN EXCLUDED.captain
          ELSE barangays.captain
        END,
        contact = CASE
          WHEN barangays.contact = 'Not recorded' THEN EXCLUDED.contact
          ELSE barangays.contact
        END,
        address = CASE
          WHEN barangays.address = 'Not recorded' THEN EXCLUDED.address
          ELSE barangays.address
        END
      RETURNING id
    ), retired AS (
      UPDATE barangays SET active = FALSE
      WHERE id = ANY(${retiredBarangayIds}::text[])
      RETURNING id
    )
           SELECT (SELECT COUNT(*) FROM upserted)::int AS updated,
           (SELECT COUNT(*) FROM retired)::int AS retired`;
}

/**
 * Reference-data seed.
 *
 * Only the barangay list and reference configuration are seeded. The roster is
 * the eleven-barangay reference for Lidlidda, Ilocos Sur, and the system cannot
 * accept a complaint without it. Its bundled office metadata is demonstration
 * data and can be replaced through the administrator editor.
 *
 * Everything else starts empty: no sample complaints, no sample accounts, no
 * invented personnel or audit rows. A real deployment begins at record zero and
 * the first administrator is created through /setup, so no default password
 * ever exists in the database or in this file.
 *
 * Idempotent: safe to run on every boot, including against an existing
 * non-empty deployment. Reconciliation never deletes a barangay or rewrites a
 * complaint, account, personnel, or ordinance record.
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

  await reconcileBarangays();

  // A deployment seeded before the ordinance directory or the category list
  // existed gets the reference set on the next boot. Adding a table must not
  // require a reset, and the inserts are ON CONFLICT DO NOTHING so a rename or
  // a deactivation by an administrator survives.
  await seedOrdinances();
  await seedCategories();

  return { seeded: count === 0, counts: await getCounts() };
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

  for (let i = 0; i < currentOrdinances.length; i++) {
    const o = currentOrdinances[i];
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
