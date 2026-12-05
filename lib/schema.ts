import { getSql } from "./db";

/**
 * BaraAction relational schema for Neon PostgreSQL.
 * Matches the three-role architecture and complaint handling workflow.
 */
export const schemaStatements: string[] = [
  `CREATE TABLE IF NOT EXISTS barangays (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    district TEXT NOT NULL,
    captain TEXT NOT NULL,
    contact TEXT NOT NULL,
    address TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    population INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS personnel (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    contact TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'barangay_admin', 'resident')),
    barangay_id TEXT REFERENCES barangays(id),
    contact TEXT,
    address TEXT,
    created_at DATE NOT NULL DEFAULT CURRENT_DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE TABLE IF NOT EXISTS complaints (
    id TEXT PRIMARY KEY,
    tracking_number TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('Online', 'Walk-in')),
    date_filed DATE NOT NULL,
    updated_at DATE NOT NULL,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    complainant_name TEXT NOT NULL,
    complainant_contact TEXT NOT NULL,
    complainant_address TEXT NOT NULL,
    description TEXT NOT NULL,
    incident_date DATE,
    incident_location TEXT NOT NULL,
    landmark TEXT,
    assigned_to TEXT,
    assigned_personnel_id TEXT REFERENCES personnel(id),
    priority TEXT NOT NULL DEFAULT 'Normal',
    resolution TEXT,
    resolution_date DATE,
    rejection_reason TEXT,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    size TEXT NOT NULL,
    uploaded_at DATE NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS actions_taken (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    personnel TEXT NOT NULL,
    remarks TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS timeline_entries (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    actor TEXT NOT NULL,
    actor_role TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    date TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    type TEXT NOT NULL,
    complaint_id TEXT REFERENCES complaints(id) ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS audit_trail (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    details TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_complaints_barangay ON complaints(barangay_id)`,
  `CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status)`,
  `CREATE INDEX IF NOT EXISTS idx_complaints_tracking ON complaints(tracking_number)`,
  `CREATE INDEX IF NOT EXISTS idx_timeline_complaint ON timeline_entries(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_actions_complaint ON actions_taken(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_attachments_complaint ON attachments(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_trail(timestamp DESC)`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ordinances (
    id TEXT PRIMARY KEY,
    number TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    enacting_body TEXT NOT NULL CHECK (enacting_body IN ('Sangguniang Bayan', 'Sangguniang Barangay')),
    barangay_id TEXT REFERENCES barangays(id),
    date_enacted DATE NOT NULL,
    effectivity_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Draft', 'Approved', 'In force', 'Repealed')),
    summary TEXT NOT NULL,
    penalties JSONB NOT NULL DEFAULT '[]'::jsonb,
    legal_basis TEXT NOT NULL,
    enforcement TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at DATE NOT NULL,
    CHECK (
      (enacting_body = 'Sangguniang Bayan' AND barangay_id IS NULL) OR
      (enacting_body = 'Sangguniang Barangay' AND barangay_id IS NOT NULL)
    )
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ordinances_barangay ON ordinances(barangay_id)`,
  `CREATE INDEX IF NOT EXISTS idx_ordinances_status ON ordinances(status)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON user_sessions(expires_at)`,
];

/**
 * Additive migrations. Each one is safe to run on every boot: they only add
 * what is missing, so an existing municipal database is upgraded in place
 * rather than dropped and re-seeded.
 */
const migrations = [
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token_hash TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_expires_at TIMESTAMPTZ`,
];

export async function createSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  for (const statement of schemaStatements) {
    await sql.query(statement);
  }
  for (const statement of migrations) {
    await sql.query(statement);
  }
}

export async function dropSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  await sql.query(`DROP TABLE IF EXISTS
    user_sessions, ordinances, audit_trail, notifications, timeline_entries,
    actions_taken, attachments, complaints, users, personnel, barangays CASCADE`);
}