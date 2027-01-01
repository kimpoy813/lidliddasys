/**
 * Local stand-in for the Neon HTTP driver, backed by PGlite.
 *
 * Enabled only by `npm run dev:pg`, which sets BARAACTION_PG_STUB=1; that
 * variable makes next.config.ts alias `@neondatabase/serverless` to this file.
 * Everything above the driver — lib/db.ts, lib/bootstrap.ts, lib/schema.ts, the
 * repository, and every route handler — is the shipped code, running unmodified
 * against a real PostgreSQL engine. That is what lets the whole complaint flow
 * (sign in, POST, redirect, detail page) be exercised in an environment with no
 * hosted database.
 *
 * It deliberately mirrors the real client's surface:
 *   - `neon()` returns a tagged template that resolves to an array of rows;
 *   - `sql.query(text, values)` takes positional parameters;
 *   - `sql.transaction([...])` runs the batch atomically.
 *
 * Never imported by application code, and never active in a normal build.
 */
// Resolved at runtime through Node's loader rather than webpack's, so PGlite
// loads its own WASM and data bundle from node_modules instead of being
// rewritten into .next/server.
const { createRequire } = require("node:module");
// PGlite lives in e2e-harness/node_modules (it is a harness dependency, not an
// application one), so resolve from the harness first, then the project.
const resolutionBases = [process.cwd() + "/e2e-harness/package.json", process.cwd() + "/package.json"];
let PGlite;
for (const base of resolutionBases) {
  try {
    // Built from parts so webpack leaves it alone as a runtime require.
    PGlite = createRequire(base)(["@electric-sql", "pglite"].join("/")).PGlite;
    break;
  } catch {
    /* try the next base */
  }
}
if (!PGlite) throw new Error("PGlite is not installed; run npm install in e2e-harness/");

// One database for the whole server process. Webpack bundles this module into
// each route chunk, so a module-level instance would give every route its own
// empty database — setup would create the schema in one place and sign-in would
// query another. The global keeps a single engine across all of them. Tests that
// need to survive a Next dev-worker restart may opt into PGlite's durable data
// directory; ordinary harness runs stay in memory by default.
const g = globalThis;
const dataDir = process.env.BARA_PGLITE_DATA_DIR || undefined;
const db = (g.__BARA_PGLITE ??= new PGlite(dataDir));

// BARA_PGLITE_LEGACY=1 mimics a deployment created by an earlier release: the
// record tables exist, but without the columns added since. Used by
// e2e-harness/legacy-schema.mjs to test that an upgrade path exists.
// BARA_PGLITE_NO_AUTOHEAL=1 keeps the legacy shape in place even after the
// schema statements run, so the "deployment is broken" state can be inspected
// and the documented recovery path (re-running setup) can be tested.
if (process.env.BARA_PGLITE_NO_AUTOHEAL === "1") {
  const realQuery = db.query.bind(db);
  db.query = async (text, values) => {
    if (
      /ADD COLUMN IF NOT EXISTS (landmark|priority|is_anonymous)/.test(text) ||
      /ADD COLUMN IF NOT EXISTS (persons_involved|hearing_at|hearing_where)/.test(text)
    ) {
      return { rows: [] };
    }
    return realQuery(text, values);
  };
}

// BARA_PGLITE_FAIL_MIGRATION=1 makes one upgrade statement fail outright — the
// state a deployment reaches when the database rejects a statement it cannot
// apply (an unsupported type, a lock, a role without the privilege). Retrying
// setup can never fix it, so the health report has to name the statement rather
// than only the column it left missing.
if (process.env.BARA_PGLITE_FAIL_MIGRATION === "1") {
  const realQuery = db.query.bind(db);
  db.query = async (text, values) => {
    if (/ADD COLUMN IF NOT EXISTS persons_involved/.test(text)) {
      const error = new Error(
        'permission denied for table complaints (simulated)'
      );
      error.code = "42501";
      throw error;
    }
    return realQuery(text, values);
  };
}

if (process.env.BARA_PGLITE_LEGACY === "1" && !g.__BARA_PGLITE_LEGACY_DONE) {
  g.__BARA_PGLITE_LEGACY_DONE = true;
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL, barangay_id TEXT, contact TEXT, address TEXT,
      created_at DATE NOT NULL DEFAULT CURRENT_DATE, active BOOLEAN NOT NULL DEFAULT TRUE);
    CREATE TABLE IF NOT EXISTS barangays (id TEXT PRIMARY KEY, name TEXT NOT NULL, district TEXT NOT NULL,
      captain TEXT NOT NULL, contact TEXT NOT NULL, address TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE, population INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY, tracking_number TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
      category TEXT NOT NULL, status TEXT NOT NULL, channel TEXT NOT NULL,
      date_filed DATE NOT NULL, updated_at DATE NOT NULL, barangay_id TEXT NOT NULL,
      complainant_name TEXT NOT NULL, complainant_contact TEXT NOT NULL,
      complainant_address TEXT NOT NULL, description TEXT NOT NULL,
      incident_date DATE, incident_location TEXT NOT NULL);
  `);
}

// BARA_PGLITE_LEGACY_RESET=1 mimics a deployment whose schema was current
// before office-assisted password recovery shipped: the columns health checks
// used to require are all present, but the two reset-request columns are not.
// Bootstrap must detect those on its own and apply the migrations, because an
// administrator cannot run SQL on a hosted database.
if (process.env.BARA_PGLITE_LEGACY_RESET === "1") {
  const realQuery = db.query.bind(db);
  db.query = async (text, values) => {
    if (!g.__BARA_LEGACY_RESET_APPLIED) {
      g.__BARA_LEGACY_RESET_APPLIED = true;
      const { readFileSync } = require("node:fs");
      const { join } = require("node:path");
      const current = readFileSync(join(process.cwd(), "db/schema.sql"), "utf8");
      await db.exec(current);
      await db.exec(`
        ALTER TABLE users DROP COLUMN IF EXISTS reset_requested_at;
        ALTER TABLE users DROP COLUMN IF EXISTS reset_request_note;
      `);
      // An already-provisioned deployment has its first administrator, so the
      // harness never has to call /api/setup (which would apply the migrations
      // itself and hide the bootstrap gap this fixture exists to reproduce).
      const { scryptSync, randomBytes } = require("node:crypto");
      const salt = randomBytes(16);
      const hash = scryptSync("MunicipalPass987", salt, 64, {
        N: 16384,
        r: 8,
        p: 1,
        maxmem: 128 * 16384 * 8 * 2,
      });
      await db.query(
        `INSERT INTO users (id, name, email, role, password_hash, active)
         VALUES ($1, $2, $3, $4, $5, TRUE)`,
        [
          "usr-harness-admin",
          "Municipal Administrator",
          "admin@lidlida.gov.ph",
          "super_admin",
          `scrypt$16384$8$1$${salt.toString("hex")}$${hash.toString("hex")}`,
        ]
      );
    }
    return realQuery(text, values);
  };
}

// PGlite serialises statements; concurrent Next.js requests must not interleave
// a transaction, so every batch funnels through one queue.
const queueState = (g.__BARA_PGLITE_QUEUE ??= { tail: Promise.resolve() });
let queue = queueState.tail;
function serialise(fn) {
  const run = queueState.tail.then(fn, fn);
  queueState.tail = run.then(
    () => undefined,
    () => undefined
  );
  queue = queueState.tail;
  return run;
}

function query(text, values = []) {
  return serialise(async () => {
    // Failure injection for atomicity tests only, never enabled in production.
    const mode = process.env.BARA_PGLITE_FAIL_AUDIT;
    const shouldFail = mode === "create" ? /WITH created AS[\s\S]*INSERT INTO complaints/.test(text)
      : mode === "update" ? /WITH changed AS[\s\S]*UPDATE complaints SET status/.test(text) : false;
    if (shouldFail && !g.__BARA_FAIL_AUDIT_INSTALLED) {
      g.__BARA_FAIL_AUDIT_INSTALLED = true;
      await db.exec(`CREATE OR REPLACE FUNCTION test_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulated audit failure'; END $$;
        CREATE TRIGGER test_fail_audit BEFORE INSERT ON audit_trail FOR EACH ROW EXECUTE FUNCTION test_fail_audit();`);
    }
    const result = await db.query(text, values);
    // Test-only fixture: emulate a record and timeline written by an older release.
    if (process.env.BARA_PGLITE_LEGACY_ASSIGNED === "1" && !g.__BARA_LEGACY_ASSIGNED_FIXTURE &&
        /WITH created AS[\s\S]*INSERT INTO complaints/.test(text) && result.rows[0]?.id) {
      g.__BARA_LEGACY_ASSIGNED_FIXTURE = true;
      const id = result.rows[0].id;
      await db.query("UPDATE complaints SET status = 'Assigned' WHERE id = $1", [id]);
      await db.query(`INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        VALUES ($1, $2, '2026-01-01 00:00', 'Assigned', 'Legacy assignment', 'Historical entry', 'Test staff', 'barangay_admin')`, [id + '-legacy', id]);
    }
    return result;
  }).then((r) => r.rows);
}

function tagged(strings, ...values) {
  if (typeof strings === "string") return query(strings, values[0] || []);
  let text = "";
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < values.length) text += `$${i + 1}`;
  }
  return query(text, values);
}

tagged.query = (text, values) => query(text, values || []);
tagged.unsafe = (text, values) => query(text, values || []);

// Neon transaction callbacks receive a lazy query builder. Keep that detail in
// the harness too: eagerly starting a normal tagged query would run it outside
// the batch transaction (and can deadlock behind this adapter's queue).
function transactionQuery(text, values = []) {
  return { __pgTransactionQuery: { text, values } };
}
function transactionTag(strings, ...values) {
  if (typeof strings === "string") return transactionQuery(strings, values[0] || []);
  let text = "";
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < values.length) text += `$${i + 1}`;
  }
  return transactionQuery(text, values);
}
transactionTag.query = (text, values) => transactionQuery(text, values || []);
transactionTag.unsafe = (text) => transactionQuery(text);

tagged.transaction = (batch) =>
  serialise(async () => {
    await db.exec("BEGIN");
    try {
      const items = typeof batch === "function" ? batch(transactionTag) : batch;
      if (!Array.isArray(items)) throw new Error("transaction expects an array of queries");
      const results = [];
      for (const item of items) {
        if (item?.__pgTransactionQuery) {
          const { text, values } = item.__pgTransactionQuery;
          results.push((await db.query(text, values)).rows);
          continue;
        }
        // Preserve the old array-of-queries fallback for existing harnesses.
        const q = typeof item === "function" ? item(tagged) : item;
        results.push(typeof q === "string" ? (await db.query(q)).rows : await q);
      }
      await db.exec("COMMIT");
      return results;
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  });

function neon() {
  return tagged;
}

module.exports = { neon, neonConfig: {} };
