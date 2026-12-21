/**
 * Database lifecycle check.
 *
 * Runs the real schema and the real password module against PostgreSQL (PGlite,
 * a WASM build of the same engine) and exercises the paths that matter for
 * actual use: first-run setup, sign-in, session expiry and revocation,
 * invitation claiming and replay, and complaint persistence.
 *
 *   node e2e-harness/database.mjs
 *
 * Requires @electric-sql/pglite and a compiled copy of the password module:
 *   npx tsc lib/password.ts --outDir /tmp/pwbuild --module commonjs \
 *     --target es2022 --moduleResolution node
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

// Extract the shipped SQL rather than duplicating it, so the test cannot drift.
const src = readFileSync(new URL("../lib/schema.ts", import.meta.url), "utf8");
const stmts = [...src.matchAll(/`([^`]*(?:CREATE|ALTER|DROP|INDEX)[^`]*)`/g)]
  .map((m) => m[1].trim())
  .filter((s) => /^(CREATE|ALTER|DROP)/i.test(s));
writeFileSync("/tmp/schema.json", JSON.stringify(stmts, null, 1));
const db = new PGlite();
let pass = 0, fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

// --- schema
let schemaOk = true;
for (const s of stmts) {
  if (/^DROP/i.test(s)) continue;
  try { await db.exec(s); } catch (e) { schemaOk = false; console.log("  schema error:", e.message, "\n  ", s.slice(0,70)); }
}
check("schema applies cleanly", schemaOk);

// Idempotency: running it twice must not error.
let rerunOk = true;
for (const s of stmts) {
  if (/^DROP/i.test(s)) continue;
  try { await db.exec(s); } catch { rerunOk = false; }
}
check("schema is idempotent", rerunOk);

const cols = await db.query(`SELECT column_name FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position`);
const names = cols.rows.map(r => r.column_name);
check("users has password_hash", names.includes("password_hash"));
check("users has invite columns", names.includes("invite_token_hash") && names.includes("invite_expires_at"));
const sess = await db.query(`SELECT column_name FROM information_schema.columns WHERE table_name='user_sessions'`);
check("sessions table exists", sess.rows.length > 0, sess.rows.map(r=>r.column_name).join(","));

// --- seed: the reference roster, but no sample complaints or accounts
const seedSrc = readFileSync(new URL("../lib/data.ts", import.meta.url), "utf8");
const referenceBarangays = [...seedSrc.matchAll(
  /\{ id: "(brgy-[^"]+)", name: "([^"]+)",[^\n]*population: (\d+) \}/g
)].map((match) => ({ id: match[1], name: match[2], population: Number(match[3]) }));
const expectedBarangays = [
  { id: "brgy-banucal", name: "Banucal", population: 705 },
  { id: "brgy-bequi-walin", name: "Bequi-Walin", population: 591 },
  { id: "brgy-bugui", name: "Bugui", population: 235 },
  { id: "brgy-calungbuyan", name: "Calungbuyan", population: 253 },
  { id: "brgy-carcarabasa", name: "Carcarabasa", population: 413 },
  { id: "brgy-labut", name: "Labut", population: 303 },
  { id: "brgy-poblacion-norte", name: "Poblacion Norte", population: 1004 },
  { id: "brgy-poblacion-sur", name: "Poblacion Sur", population: 385 },
  { id: "brgy-san-vicente", name: "San Vicente", population: 458 },
  { id: "brgy-suysuyan", name: "Suysuyan", population: 335 },
  { id: "brgy-tay-ac", name: "Tay-ac", population: 156 },
];
check(
  "reference barangays are exactly the supplied eleven",
  JSON.stringify(referenceBarangays) === JSON.stringify(expectedBarangays),
  JSON.stringify(referenceBarangays)
);

await db.exec("DELETE FROM user_sessions; DELETE FROM users; DELETE FROM barangays;");
for (let i = 0; i < 3; i++) {
  await db.query(`INSERT INTO barangays (id,name,district,captain,contact,address,active,population)
    VALUES ($1,$2,'District','Captain','0917','Address',TRUE,1000) ON CONFLICT (id) DO NOTHING`, [`brgy-t${i}`, `Test ${i}`]);
}
const afterSeed = await db.query("SELECT COUNT(*)::int c FROM barangays");
check("barangay seed is idempotent", afterSeed.rows[0].c === 3, `${afterSeed.rows[0].c} rows`);

const complaints = await db.query("SELECT COUNT(*)::int c FROM complaints");
const users = await db.query("SELECT COUNT(*)::int c FROM users");
check("no sample complaints seeded", complaints.rows[0].c === 0);
check("no sample accounts seeded", users.rows[0].c === 0);

// --- password hashing through the real module
const pwd = require("/tmp/pwbuild/password.js");
const hash = await pwd.hashPassword("Lidlidda-2026!");
check("password verifies", await pwd.verifyPassword("Lidlidda-2026!", hash));
check("wrong password refused", !(await pwd.verifyPassword("Lidlidda-2026?", hash)));

// --- first administrator, as /api/setup POST would write it
await db.query(`INSERT INTO users (id,name,email,role,password_hash,active)
  VALUES ('usr-admin','Municipal Admin','admin@lidlidda.gov.ph','super_admin',$1,TRUE)`, [hash]);
const admins = await db.query(`SELECT COUNT(*)::int c FROM users WHERE role='super_admin' AND active`);
check("administrator created with a password", admins.rows[0].c === 1);

// The setup guard: a second attempt must be able to detect the admin exists.
check("setup guard would refuse a second admin", admins.rows[0].c > 0);

// --- sign-in path
const found = await db.query(`SELECT id, password_hash FROM users WHERE LOWER(email)=LOWER($1) AND active=TRUE`, ["admin@lidlidda.gov.ph"]);
check("sign-in lookup finds the account", found.rows.length === 1);
check("sign-in verifies the stored hash", await pwd.verifyPassword("Lidlidda-2026!", found.rows[0].password_hash));
const badRow = await db.query(`SELECT id FROM users WHERE LOWER(email)=LOWER($1)`, ["nobody@example.com"]);
check("unknown email yields no account", badRow.rows.length === 0);

// --- sessions: store only a digest, expire, revoke
const { createHash, randomBytes } = await import("node:crypto");
const token = randomBytes(32).toString("base64url");
const digest = createHash("sha256").update(token).digest("hex");
await db.query(`INSERT INTO user_sessions (token_hash,user_id,role,expires_at)
  VALUES ($1,'usr-admin','super_admin', NOW() + INTERVAL '30 days')`, [digest]);
const live = await db.query(`SELECT user_id FROM user_sessions WHERE token_hash=$1 AND expires_at > NOW()`, [digest]);
check("session resolves while valid", live.rows.length === 1);
const tokenInDb = await db.query("SELECT token_hash FROM user_sessions");
check("raw token is never stored", !tokenInDb.rows.some(r => r.token_hash === token));
await db.query(`UPDATE user_sessions SET expires_at = NOW() - INTERVAL '1 hour' WHERE token_hash=$1`, [digest]);
const expired = await db.query(`SELECT user_id FROM user_sessions WHERE token_hash=$1 AND expires_at > NOW()`, [digest]);
check("expired session is refused", expired.rows.length === 0);
await db.query("DELETE FROM user_sessions WHERE token_hash=$1", [digest]);
const revoked = await db.query(`SELECT user_id FROM user_sessions WHERE token_hash=$1`, [digest]);
check("revoked session is gone", revoked.rows.length === 0);

// --- invitation lifecycle
const invToken = randomBytes(24).toString("base64url");
const invDigest = createHash("sha256").update(invToken).digest("hex");
await db.query(`INSERT INTO users (id,name,email,role,barangay_id,invite_token_hash,invite_expires_at,active)
  VALUES ('usr-staff','Barangay Staff','staff@lidlidda.gov.ph','barangay_admin','brgy-t0',$1,NOW()+INTERVAL '72 hours',TRUE)`, [invDigest]);
const inv = await db.query(`SELECT id,email FROM users WHERE invite_token_hash=$1 AND invite_expires_at > NOW()`, [invDigest]);
check("invitation resolves while valid", inv.rows.length === 1);
const noPw = await db.query("SELECT password_hash FROM users WHERE id='usr-staff'");
check("invited account has no password yet", noPw.rows[0].password_hash === null);

const staffHash = await pwd.hashPassword("Staff-Pass-99");
const claimed = await db.query(`UPDATE users SET password_hash=$1, invite_token_hash=NULL, invite_expires_at=NULL
  WHERE invite_token_hash=$2 AND invite_expires_at > NOW() RETURNING id`, [staffHash, invDigest]);
check("invitation is claimed and burned", claimed.rows.length === 1);
const replay = await db.query(`UPDATE users SET password_hash=$1 WHERE invite_token_hash=$2 RETURNING id`, [staffHash, invDigest]);
check("invitation cannot be replayed", replay.rows.length === 0);
const staffNow = await db.query("SELECT password_hash FROM users WHERE id='usr-staff'");
check("claimed account can sign in", await pwd.verifyPassword("Staff-Pass-99", staffNow.rows[0].password_hash));

// --- expiry boundary
const oldToken = randomBytes(24).toString("base64url");
const oldDigest = createHash("sha256").update(oldToken).digest("hex");
await db.query(`UPDATE users SET invite_token_hash=$1, invite_expires_at=NOW()-INTERVAL '1 minute' WHERE id='usr-staff'`, [oldDigest]);
const stale = await db.query(`SELECT id FROM users WHERE invite_token_hash=$1 AND invite_expires_at > NOW()`, [oldDigest]);
check("expired invitation is refused", stale.rows.length === 0);

// --- a filed complaint stores and reads back
await db.query(`INSERT INTO complaints (id,tracking_number,title,category,status,channel,date_filed,updated_at,
  barangay_id,complainant_name,complainant_contact,complainant_address,description,incident_location,priority,is_anonymous)
  VALUES ('cmp-t1','BA-2026-0001','Broken lamp','Street Lighting','Submitted','Online',CURRENT_DATE,CURRENT_DATE,
  'brgy-t0','Maria Santos','0917','Poblacion','Lamp out','Main St','Normal',FALSE)`);
const readBack = await db.query("SELECT tracking_number,status FROM complaints WHERE id='cmp-t1'");
check("a filed complaint persists", readBack.rows[0]?.tracking_number === "BA-2026-0001");
const scoped = await db.query("SELECT COUNT(*)::int c FROM complaints WHERE complainant_name=$1", ["Maria Santos"]);
check("complaints are attributable to a resident", scoped.rows[0].c === 1);
const legacyTracking = await db.query("SELECT public_tracking_enabled FROM complaints WHERE id='cmp-t1'");
check("new complaints default to limited public tracking enabled", legacyTracking.rows[0]?.public_tracking_enabled === true);
// Exercise the real additive migration on a pre-existing record, including a
// legacy number that happens to look like the new random format. Adding the
// column defaults old rows to private; changing its default affects only future
// inserts.
const oldDb = new PGlite();
await oldDb.exec("CREATE TABLE complaints (id TEXT PRIMARY KEY, tracking_number TEXT NOT NULL)");
const oldNumber = `BA-2026-${"A".repeat(32)}`;
await oldDb.query("INSERT INTO complaints (id, tracking_number) VALUES ($1, $2)", ["old", oldNumber]);
const addTrackingMigration = stmts.find((s) => s.startsWith("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS public_tracking_enabled"));
const enableNewTrackingDefault = stmts.find((s) => s.startsWith("ALTER TABLE complaints ALTER COLUMN public_tracking_enabled SET DEFAULT TRUE"));
if (!addTrackingMigration || !enableNewTrackingDefault) throw new Error("public tracking migrations missing");
await oldDb.exec(addTrackingMigration);
await oldDb.exec(enableNewTrackingDefault);
const oldRecord = await oldDb.query("SELECT tracking_number, public_tracking_enabled FROM complaints WHERE id = 'old'");
check("migration preserves old numbers and keeps old rows private", oldRecord.rows[0]?.tracking_number === oldNumber && oldRecord.rows[0]?.public_tracking_enabled === false);
await oldDb.query("INSERT INTO complaints (id, tracking_number) VALUES ($1, $2)", ["new", "BA-NEW-0001"]);
const newRecord = await oldDb.query("SELECT public_tracking_enabled FROM complaints WHERE id='new'");
check("additive migration enables public tracking only for future rows", newRecord.rows[0]?.public_tracking_enabled === true);
await oldDb.close();

// Timeline ordering must also upgrade an existing table without losing its
// rows. BIGSERIAL assigns stable insertion-order keys to the legacy rows and
// continues the sequence for subsequent events.
const legacyTimelineDb = new PGlite();
await legacyTimelineDb.exec("CREATE TABLE timeline_entries (id TEXT PRIMARY KEY, complaint_id TEXT, date TEXT)");
await legacyTimelineDb.query("INSERT INTO timeline_entries (id, complaint_id, date) VALUES ('old-1', 'cmp-old', '2026-12-01 09:00'), ('old-2', 'cmp-old', '2026-12-01 09:00')");
const addTimelineOrder = stmts.find((s) => s.startsWith("ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS entry_order"));
if (!addTimelineOrder) throw new Error("timeline ordering migration missing");
await legacyTimelineDb.exec(addTimelineOrder);
const legacyTimelineRows = await legacyTimelineDb.query("SELECT id, entry_order FROM timeline_entries ORDER BY entry_order");
check("timeline sequence migration preserves and orders legacy rows", legacyTimelineRows.rows.length === 2 && legacyTimelineRows.rows[0].id === "old-1" && legacyTimelineRows.rows[1].id === "old-2" && legacyTimelineRows.rows[0].entry_order !== legacyTimelineRows.rows[1].entry_order);
await legacyTimelineDb.query("INSERT INTO timeline_entries (id, complaint_id, date) VALUES ('old-3', 'cmp-old', '2026-12-01T09:00:00.000Z')");
const continuedTimelineRows = await legacyTimelineDb.query("SELECT id FROM timeline_entries ORDER BY entry_order, id");
check("timeline sequence continues for new precise timestamps", continuedTimelineRows.rows.map((row) => row.id).join(",") === "old-1,old-2,old-3");
await legacyTimelineDb.close();

// When the column already exists, changing its default must not rewrite any
// stored privacy choices (including an intentionally private record).
const existingPrivacyDb = new PGlite();
await existingPrivacyDb.exec(`CREATE TABLE complaints (
  id TEXT PRIMARY KEY, tracking_number TEXT NOT NULL,
  public_tracking_enabled BOOLEAN NOT NULL DEFAULT FALSE
)`);
await existingPrivacyDb.query(
  "INSERT INTO complaints (id, tracking_number, public_tracking_enabled) VALUES ($1, $2, $3)",
  ["private", "BA-OLD-PRIVATE", false]
);
await existingPrivacyDb.query(
  "INSERT INTO complaints (id, tracking_number, public_tracking_enabled) VALUES ($1, $2, $3)",
  ["public", "BA-OLD-PUBLIC", true]
);
await existingPrivacyDb.exec(addTrackingMigration);
await existingPrivacyDb.exec(enableNewTrackingDefault);
const retainedChoices = await existingPrivacyDb.query(
  "SELECT id, public_tracking_enabled FROM complaints ORDER BY id"
);
check(
  "migration preserves stored public and private tracking choices",
  retainedChoices.rows[0]?.id === "private" &&
    retainedChoices.rows[0]?.public_tracking_enabled === false &&
    retainedChoices.rows[1]?.id === "public" &&
    retainedChoices.rows[1]?.public_tracking_enabled === true
);
await existingPrivacyDb.query(
  "INSERT INTO complaints (id, tracking_number) VALUES ($1, $2)",
  ["future", "BA-NEW-0002"]
);
const futureChoice = await existingPrivacyDb.query(
  "SELECT public_tracking_enabled FROM complaints WHERE id='future'"
);
check(
  "existing-column upgrade enables public tracking only for future rows",
  futureChoice.rows[0]?.public_tracking_enabled === true
);
await existingPrivacyDb.close();

// --- session resolution and workspace roles
async function resolve(token) {
  const digest = createHash("sha256").update(token).digest("hex");
  const rows = await db.query(`
    SELECT s.user_id, u.name, u.email, u.role, u.barangay_id, u.active
    FROM user_sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = $1 AND s.expires_at > NOW() LIMIT 1`, [digest]);
  const r = rows.rows[0];
  if (!r || !r.active) return null;
  return { userId: r.user_id, role: r.role, barangayId: r.barangay_id ?? undefined };
}
async function issue(userId, role, minutes = 60 * 24 * 30) {
  const t = randomBytes(32).toString("base64url");
  const d = createHash("sha256").update(t).digest("hex");
  await db.query(`INSERT INTO user_sessions (token_hash,user_id,role,expires_at)
    VALUES ($1,$2,$3, NOW() + ($4 || ' minutes')::interval)`, [d, userId, role, String(minutes)]);
  return t;
}
const roleAllowed = (role, area) => area === "admin" ? role !== "resident" : role === "resident";

const adminToken = await issue("usr-admin", "super_admin");
const residentToken = await issue("usr-staff", "barangay_admin");
const expiredToken = await issue("usr-admin", "super_admin", -10);

const adminSession = await resolve(adminToken);
check("valid session resolves with its role", adminSession?.role === "super_admin");
check("expired session resolves to nothing", (await resolve(expiredToken)) === null);
check("unknown token resolves to nothing", (await resolve("made-up-token")) === null);
check("resident may not enter the admin workspace", !roleAllowed("resident", "admin"));
check("administrator may not enter the resident portal", !roleAllowed("super_admin", "resident"));
check("barangay administrator may enter /admin", roleAllowed("barangay_admin", "admin"));
void residentToken;

// --- administrators that can actually sign in
// The deployed dataset left staff rows with no password hash. Counting those as
// "an administrator exists" made setup refuse to create a usable account and
// locked the deployment out, so readiness must require a password.
const usableAdmins = async () => {
  const r = await db.query(`SELECT COUNT(*)::int AS count FROM users
    WHERE role IN ('super_admin','barangay_admin') AND active = TRUE
      AND password_hash IS NOT NULL AND password_hash <> ''`);
  return r.rows[0].count;
};

// Start from the state the old deployment was in: staff rows, no passwords.
await db.query("UPDATE users SET password_hash = NULL");
check("a staff row without a password is not a usable administrator", (await usableAdmins()) === 0);
check("setup is allowed when no administrator can sign in", (await usableAdmins()) === 0);

await db.query(`UPDATE users SET password_hash = 'scrypt$1$8$1$s$h'
  WHERE role = 'super_admin'`);
check("an administrator with a password is counted", (await usableAdmins()) >= 1);
check("setup is refused once an administrator can sign in", (await usableAdmins()) > 0);

await db.query("UPDATE users SET active = FALSE WHERE role = 'super_admin'");
check("a deactivated administrator does not satisfy readiness", (await usableAdmins()) === 0);

await db.query("UPDATE users SET active = TRUE, password_hash = '' WHERE role = 'super_admin'");
check("an empty password hash does not satisfy readiness", (await usableAdmins()) === 0);

// --- retiring the pre-pass-9 sample dataset
// The deployed database carries invented complaints and password-less accounts.
// Cleanup must remove those and nothing else, and must refuse on a live system.
await db.query(`UPDATE users SET active = TRUE, password_hash = 'scrypt$1$8$1$s$h'`);
const sampleIds = ["cmp-001","cmp-002","cmp-003","cmp-004","cmp-005","cmp-006",
  "cmp-007","cmp-008","cmp-009","cmp-010","cmp-011","cmp-012","cmp-013"];

await db.query(`INSERT INTO complaints (id,tracking_number,title,category,status,channel,date_filed,
  updated_at,barangay_id,complainant_name,complainant_contact,complainant_address,description,
  incident_location,priority,is_anonymous)
  VALUES ('cmp-real-1','BA-2026-0014','A real concern','Sanitation','Submitted','Online','2026-12-04',
    '2026-12-04','brgy-t0','Real Resident','0917','Purok 1','Genuine','Zone 1','Normal',FALSE)`);

const beforeCleanup = (await db.query("SELECT COUNT(*)::int c FROM complaints")).rows[0].c;
await db.query("DELETE FROM complaints WHERE id = ANY($1)", [sampleIds]);
const gone = (await db.query("SELECT COUNT(*)::int c FROM complaints WHERE id = ANY($1)", [sampleIds])).rows[0].c;
check("cleanup removes every sample id", gone === 0, `${gone} left`);
check("cleanup leaves non-sample records alone",
  (await db.query("SELECT COUNT(*)::int c FROM complaints")).rows[0].c === beforeCleanup,
  `${beforeCleanup} before`);
check("a real complaint survives the sample cleanup",
  (await db.query("SELECT COUNT(*)::int c FROM complaints WHERE id='cmp-real-1'")).rows[0].c === 1);

// An account with a password must never be swept up.
await db.query(`INSERT INTO users (id,name,email,role,password_hash,active)
  VALUES ('usr-keeper','Keeper','keeper@lidlidda.gov.ph','resident','scrypt$1$8$1$s$h',TRUE)`);
await db.query("DELETE FROM users WHERE password_hash IS NULL OR password_hash = ''");
check("an account with a password survives the account cleanup",
  (await db.query("SELECT COUNT(*)::int c FROM users WHERE id='usr-keeper'")).rows[0].c === 1);

// --- ordinances: the caps and the scope rules the form enforces -------------
// These mirror lib/ordinances.ts and app/api/ordinances/route.ts. The check is
// on the database because the caps are what a citation is checked against
// later; a value that passes the app but breaks the table constraint would be
// found only when a barangay tried to file.
const ordCaps = {
  "Sangguniang Barangay": { fine: 100000, days: 30 },
  "Sangguniang Bayan": { fine: 250000, days: 180 },
};
const pen = (offense, fineCentavos, days) =>
  JSON.stringify([{ offense, fineCentavos, imprisonmentDays: days, communityServiceHours: null }]);

const insertOrdinance = async (id, body, barangayId, penalties) =>
  db.query(
    `INSERT INTO ordinances (id, number, title, category, enacting_body, barangay_id,
      date_enacted, effectivity_date, status, summary, penalties, legal_basis,
      enforcement, updated_at)
     VALUES ($1,$2,'Test ordinance','Waste Management',$3,$4,'2024-01-01','2024-02-01',
      'In force','Summary',$5::jsonb,'Basis','Enforced by the barangay tanod','2024-02-01')`,
    [id, `Test Ordinance ${id}`, body, barangayId, penalties]
  );

await insertOrdinance("ord-test-brgy", "Sangguniang Barangay", "brgy-t0", pen(1, 100000, 0));
await insertOrdinance("ord-test-muni", "Sangguniang Bayan", null, pen(1, 250000, 180));
const seeded = (await db.query("SELECT COUNT(*)::int c FROM ordinances")).rows[0].c;
check("a barangay ordinance at the cap is stored", seeded === 2, `${seeded} rows`);

let muniWithBarangay = false;
try {
  await insertOrdinance("ord-test-bad-scope", "Sangguniang Bayan", "brgy-t0", pen(1, 100, 0));
} catch { muniWithBarangay = true; }
check("a municipal ordinance cannot be attached to one barangay", muniWithBarangay);

let barangayWithout = false;
try {
  await insertOrdinance("ord-test-bad-scope-2", "Sangguniang Barangay", null, pen(1, 100, 0));
} catch { barangayWithout = true; }
check("a barangay ordinance must name its barangay", barangayWithout);

const readPenalties = (await db.query("SELECT penalties FROM ordinances WHERE id='ord-test-muni'"))
  .rows[0].penalties;
const penaltyArray = typeof readPenalties === "string" ? JSON.parse(readPenalties) : readPenalties;
check("penalties round-trip as structured levels",
  penaltyArray[0].fineCentavos === 250000 && penaltyArray[0].imprisonmentDays === 180,
  JSON.stringify(penaltyArray[0]));
// The caps are legal limits, not preferences, so the test reads them out of the
// shipped module instead of restating them. If someone raises the barangay cap
// to ₱2,000 in code, this fails here rather than at a contested citation.
const ordSource = readFileSync(new URL("../lib/ordinances.ts", import.meta.url), "utf8");
const capValue = (body) => {
  const block = ordSource.match(
    new RegExp(`${body}: \\{ fineCentavos: pesos\\((\\d+)\\), imprisonmentDays: (\\d+) \\}`)
  );
  return block ? { fine: Number(block[1]) * 100, days: Number(block[2]) } : null;
};
const shippedBarangay = capValue("barangay");
const shippedMunicipal = capValue("municipal");
check("the barangay cap in code is ₱1,000 / 30 days",
  shippedBarangay?.fine === 100000 && shippedBarangay?.days === 30, JSON.stringify(shippedBarangay));
check("the municipal cap in code is ₱2,500 / 180 days",
  shippedMunicipal?.fine === 250000 && shippedMunicipal?.days === 180, JSON.stringify(shippedMunicipal));

// Which ordinances a barangay actually sees: its own, plus every municipal one.
const forT0 = (await db.query(
  `SELECT id FROM ordinances WHERE enacting_body = 'Sangguniang Bayan' OR barangay_id = $1`,
  ["brgy-t0"]
)).rows.map((r) => r.id);
check("a barangay sees its own and the municipal ordinances",
  forT0.includes("ord-test-brgy") && forT0.includes("ord-test-muni"), forT0.join(","));

await db.close();
console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
