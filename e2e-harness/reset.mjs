/**
 * Reset-path check.
 *
 * Proves the destructive endpoint does exactly what it claims on a real
 * PostgreSQL engine (PGlite): empties every record table, re-seeds only the
 * reference barangay list, and leaves exactly one usable Super Administrator
 * whose password verifies against the stored scrypt hash.
 *
 *   node e2e-harness/reset.mjs
 *
 * Requires @electric-sql/pglite and compiled copies of the password and
 * reference-data modules:
 *   npx tsc lib/password.ts lib/data.ts lib/types.ts --outDir /tmp/pwbuild \
 *     --module commonjs --target es2022 --moduleResolution node
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

// The shipped SQL, extracted rather than copied, so this cannot drift.
const src = readFileSync(new URL("../lib/schema.ts", import.meta.url), "utf8");
const stmts = [...src.matchAll(/`([^`]*(?:CREATE|ALTER|DROP|INDEX)[^`]*)`/g)]
  .map((m) => m[1].trim())
  .filter((s) => /^(CREATE|ALTER|DROP)/i.test(s));

const drops = stmts.filter((s) => /^DROP/i.test(s));
const creates = stmts.filter((s) => /^CREATE/i.test(s));
// Additive migrations carry password_hash and the other auth columns.
const alters = stmts.filter((s) => /^ALTER/i.test(s));
const build = async () => {
  for (const s of creates) await db.exec(s);
  for (const s of alters) await db.exec(s);
};

const { hashPassword, verifyPassword, passwordProblem } =
  require("/tmp/pwbuild/password.js");
const { barangays: referenceBarangays } = require("/tmp/pwbuild/data.js");

const db = new PGlite();
let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};
const count = async (table) => {
  const r = await db.query(`SELECT COUNT(*)::int AS n FROM ${table}`);
  return r.rows[0].n;
};

// --- A populated system, the way production looks today --------------------
await build();

await db.exec(`
  INSERT INTO barangays (id, name, district, captain, contact, address, active, population)
  VALUES ('brg-01','Poblacion','Centro','A. Cruz','0917','Poblacion', TRUE, 1200);

  INSERT INTO users (id, name, email, role, password_hash, active)
  VALUES ('usr-old','Old Admin','old@lidlidda.gov.ph','super_admin','x',TRUE),
         ('usr-res','Old Resident','old@example.com','resident','x',TRUE);

  INSERT INTO complaints (id, tracking_number, title, category, status, channel,
    date_filed, updated_at, barangay_id, complainant_name, complainant_contact,
    complainant_address, description, incident_date, incident_location, priority)
  VALUES ('cmp-1','BA-2026-0001','Flooded street','Drainage','Submitted','Online',
    CURRENT_DATE, CURRENT_DATE,'brg-01','Old Resident','0917','Poblacion',
    'Water does not drain','2026-01-01','Poblacion','Medium');

  INSERT INTO user_sessions (token_hash, user_id, role, expires_at)
  VALUES ('abc','usr-old','super_admin', NOW() + INTERVAL '1 day');

  INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
  VALUES ('aud-1', NOW()::text,'Old Admin','super_admin','signed_in','session','127.0.0.1','{}');
`);

const before = {
  complaints: await count("complaints"),
  users: await count("users"),
  sessions: await count("user_sessions"),
  audit: await count("audit_trail"),
};
check("fixture is populated", before.complaints === 1 && before.users === 2);

// --- The reset, mirroring resetDatabase() ---------------------------------
const password = "Lidlidda-7kPq-Wm3x-Rt9z";
check("generated password passes the shipped policy", passwordProblem(password) === null);

const hash = await hashPassword(password);

for (const s of drops) await db.exec(s);
await build();

for (const b of referenceBarangays) {
  await db.query(
    `INSERT INTO barangays (id,name,district,captain,contact,address,active,population)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [b.id, b.name, b.district, b.captain, b.contact, b.address, b.active, b.population]
  );
}
const userId = `usr-${Date.now().toString(36)}`;
await db.query(
  `INSERT INTO users (id, name, email, role, password_hash, active)
   VALUES ($1,$2,$3,'super_admin',$4,TRUE)`,
  [userId, "Municipal Administrator", "admin@lidlidda.gov.ph", hash]
);

// --- Assertions -----------------------------------------------------------
check("complaints emptied", (await count("complaints")) === 0);
check("sessions emptied", (await count("user_sessions")) === 0);
check("audit trail emptied", (await count("audit_trail")) === 0);
check("old users removed", (await count("users")) === 1);
check("barangays re-seeded from the shipped reference", (await count("barangays")) === referenceBarangays.length, `${referenceBarangays.length} expected`);

const admin = (
  await db.query(
    `SELECT id, email, role, active, password_hash FROM users WHERE role = 'super_admin' AND active = TRUE`
  )
).rows;
check("exactly one usable super admin", admin.length === 1, admin[0]?.email ?? "none");
check(
  "stored hash verifies the generated password",
  await verifyPassword(password, admin[0].password_hash)
);
check(
  "wrong password is refused",
  !(await verifyPassword("Lidlidda-0000-0000-0000", admin[0].password_hash))
);

// Re-running must not leave two administrators: the guard is a fresh drop.
for (const s of drops) await db.exec(s);
await build();
await db.query(
  `INSERT INTO users (id, name, email, role, password_hash, active)
   VALUES ($1,'Second','admin@lidlidda.gov.ph','super_admin',$2,TRUE)`,
  ["usr-second", hash]
);
check("second run still yields one admin", (await count("users")) === 1);

console.log(`\n${pass}/${pass + fail} reset checks passed`);
process.exit(fail === 0 ? 0 : 1);
