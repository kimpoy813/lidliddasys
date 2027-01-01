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
    previous_tracking_number TEXT,
    public_tracking_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('Online', 'Walk-in')),
    date_filed DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at DATE NOT NULL,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    resident_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    complainant_name TEXT NOT NULL,
    complainant_contact TEXT NOT NULL,
    complainant_address TEXT NOT NULL,
    description TEXT NOT NULL,
    incident_date DATE,
    incident_location TEXT NOT NULL,
    landmark TEXT,
    persons_involved TEXT,
    hearing_at TEXT,
    hearing_where TEXT,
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
    content BYTEA,
    slot INTEGER,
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
    entry_order BIGSERIAL,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    actor TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    hearing_id TEXT,
    staff_only BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    recipient_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    date TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    type TEXT NOT NULL,
    complaint_id TEXT REFERENCES complaints(id) ON DELETE SET NULL,
    hearing_id TEXT,
    staff_only BOOLEAN NOT NULL DEFAULT FALSE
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
  // The hearing-link index is created by the additive migration below. On an
  // older database the base CREATE TABLE is a no-op, so creating it here would
  // reference hearing_id before that column exists.
  `CREATE INDEX IF NOT EXISTS idx_actions_complaint ON actions_taken(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_attachments_complaint ON attachments(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_trail(timestamp DESC)`,
  // --- Configuration (spec §8, §9) ---------------------------------------
  //
  // Configuration tables an administrator edits, so the municipality can add a
  // category, narrow a role's reach, or control interface translations without
  // a deployment.
  //
  // `complaint_categories` is deliberately *not* a foreign key target from
  // complaints: a record keeps the category name it was filed under, so renaming
  // a category in 2027 does not rewrite what 400 complaints said in 2026. The
  // table governs what can be *chosen*, and the register groups by the stored
  // text.
  //
  // `access_permissions` is a role capability matrix, not per-person grants:
  // the spec forbids extra roles and departmental routing, so the only sensible
  // thing to configure is what each of the three roles may do.
  `CREATE TABLE IF NOT EXISTS complaint_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS access_permissions (
    role TEXT NOT NULL,
    capability TEXT NOT NULL,
    allowed BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role, capability)
  )`,
  // Municipality-wide switches; no user preference belongs in this table.
  `CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value BOOLEAN NOT NULL,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  // --- Hearings (spec §7) -----------------------------------------------
  //
  // A hearing is an event, not a status. The complaint's status still moves
  // through the four spec stages; a hearing has its own life (Scheduled →
  // Rescheduled / Conducted / Cancelled) and a complaint may hold several over
  // time. Keeping them in their own table is what makes "additional hearings"
  // and the calendar possible without inventing a fifth complaint status.
  //
  // `hearing_at` is a real timestamp so the conflict check can compare ranges;
  // the legacy TEXT column on `complaints` remains for the one-line summary the
  // register prints.
  `CREATE TABLE IF NOT EXISTS hearings (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    status TEXT NOT NULL DEFAULT 'Scheduled',
    hearing_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    venue TEXT NOT NULL,
    purpose TEXT NOT NULL,
    attendees TEXT,
    remarks TEXT,
    outcome TEXT,
    attendance_note TEXT,
    rescheduled_from_id TEXT,
    cancellation_reason TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hearings_complaint ON hearings(complaint_id)`,
  `CREATE INDEX IF NOT EXISTS idx_hearings_schedule ON hearings(barangay_id, hearing_at)`,

  // --- Persons involved (spec §3) --------------------------------------
  //
  // A complaint may name several people, each with a name, an address, an
  // involvement role and a note. All four fields are optional: the spec forbids
  // requiring identification, and a witness is often a description rather than
  // a name.
  //
  // `involvement_answer` records the Yes/No/Unknown answer itself, because
  // "no other person involved" and "not known whether anyone else was
  // involved" are different facts about a case and neither is an empty list.
  `CREATE TABLE IF NOT EXISTS complaint_persons (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    name TEXT,
    address TEXT,
    involvement TEXT NOT NULL DEFAULT 'Person complained against',
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_persons_complaint ON complaint_persons(complaint_id)`,

  // --- Katarungang Pambarangay and IDR ---------------------------------
  // KP stages belong to kp_cases, never to complaints.status. A complaint keeps
  // its four-stage lifecycle and a KP case is linked to it one-to-one.
  `CREATE TABLE IF NOT EXISTS kp_screenings (
    complaint_id TEXT PRIMARY KEY REFERENCES complaints(id) ON DELETE CASCADE,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    covered BOOLEAN NOT NULL DEFAULT FALSE,
    sensitive BOOLEAN NOT NULL DEFAULT FALSE,
    exclusion_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
    staff_attested BOOLEAN NOT NULL DEFAULT FALSE,
    attested_at TIMESTAMPTZ,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kp_screenings_barangay ON kp_screenings(barangay_id)`,
  `CREATE TABLE IF NOT EXISTS kp_cases (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    barangay_case_no TEXT NOT NULL,
    nature_for TEXT NOT NULL,
    dispute_class TEXT NOT NULL CHECK (dispute_class IN ('Criminal', 'Civil', 'Others')),
    stage TEXT NOT NULL DEFAULT 'Filed',
    outcome TEXT NOT NULL DEFAULT 'Pending',
    settlement_method TEXT,
    venue_basis TEXT NOT NULL,
    screening JSONB NOT NULL DEFAULT '{}'::jsonb,
    venue_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    monitoring_notes TEXT,
    filed_date DATE NOT NULL,
    settlement_date DATE,
    final_outcome_date DATE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kp_cases_barangay ON kp_cases(barangay_id)`,
  `CREATE INDEX IF NOT EXISTS idx_kp_cases_filed ON kp_cases(filed_date)`,
  `CREATE TABLE IF NOT EXISTS kp_stage_events (
    id TEXT PRIMARY KEY,
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    hearing_id TEXT REFERENCES hearings(id) ON DELETE SET NULL,
    stage TEXT NOT NULL,
    event_date DATE NOT NULL,
    title TEXT NOT NULL,
    notes TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kp_stage_events_case ON kp_stage_events(kp_case_id, event_date)`,
  `CREATE TABLE IF NOT EXISTS kp_case_persons (
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    complaint_person_id TEXT NOT NULL REFERENCES complaint_persons(id) ON DELETE CASCADE,
    side TEXT NOT NULL CHECK (side IN ('Complainant', 'Respondent')),
    PRIMARY KEY (kp_case_id, complaint_person_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kp_case_persons_case ON kp_case_persons(kp_case_id)`,
  `CREATE TABLE IF NOT EXISTS lupon_members (
    id TEXT PRIMARY KEY,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    name TEXT NOT NULL,
    contact TEXT,
    appointment_date DATE,
    oath_date DATE,
    withdrawal_date DATE,
    withdrawal_grounds TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    term_ends DATE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lupon_members_barangay ON lupon_members(barangay_id, active)`,
  `CREATE TABLE IF NOT EXISTS pangkat_members (
    id TEXT PRIMARY KEY,
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    lupon_member_id TEXT NOT NULL REFERENCES lupon_members(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'Member',
    selection_date DATE NOT NULL,
    created_by TEXT NOT NULL,
    UNIQUE (kp_case_id, lupon_member_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pangkat_members_case ON pangkat_members(kp_case_id)`,
  `CREATE TABLE IF NOT EXISTS kp_holidays (
    id TEXT PRIMARY KEY,
    holiday_date DATE NOT NULL,
    name TEXT NOT NULL,
    barangay_id TEXT REFERENCES barangays(id),
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kp_holidays_date ON kp_holidays(holiday_date)`,
  `CREATE TABLE IF NOT EXISTS referrals (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    kp_case_id TEXT REFERENCES kp_cases(id) ON DELETE SET NULL,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    destination TEXT NOT NULL,
    client_type TEXT NOT NULL DEFAULT 'WC' CHECK (client_type IN ('WC', 'LC', 'PC', 'OC')),
    tracking_reference TEXT NOT NULL,
    released_date DATE NOT NULL,
    letter_generated BOOLEAN NOT NULL DEFAULT FALSE,
    letter_generated_at TIMESTAMPTZ,
    letter_template_status TEXT NOT NULL DEFAULT 'pending-source-verification',
    response_status TEXT NOT NULL DEFAULT 'Awaiting response',
    response_date DATE,
    follow_up_date DATE,
    follow_up_completed_date DATE,
    css_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    css_completed_date DATE,
    walk_in_name TEXT,
    walk_in_address TEXT,
    walk_in_contact TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_referrals_barangay ON referrals(barangay_id)`,
  `CREATE INDEX IF NOT EXISTS idx_referrals_follow_up ON referrals(follow_up_date)`,
  `CREATE TABLE IF NOT EXISTS idr_cases (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    community TEXT NOT NULL,
    tribe TEXT NOT NULL,
    ancestral_domain TEXT NOT NULL,
    tribal_leader TEXT,
    ipo_president TEXT,
    documenter TEXT,
    elders JSONB NOT NULL DEFAULT '[]'::jsonb,
    venue_basis TEXT NOT NULL,
    venue_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    hearing_type TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'Filed',
    outcome TEXT NOT NULL DEFAULT 'Pending',
    monitoring_notes TEXT,
    filed_date DATE NOT NULL,
    settlement_date DATE,
    final_outcome_date DATE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_idr_cases_barangay ON idr_cases(barangay_id)`,
  `CREATE TABLE IF NOT EXISTS idr_hearing_events (
    id TEXT PRIMARY KEY,
    idr_case_id TEXT NOT NULL REFERENCES idr_cases(id) ON DELETE CASCADE,
    hearing_id TEXT REFERENCES hearings(id) ON DELETE SET NULL,
    sequence INTEGER NOT NULL,
    term TEXT NOT NULL,
    event_date DATE NOT NULL,
    notes TEXT,
    disposition_type TEXT,
    disposition_notes TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_idr_events_case ON idr_hearing_events(idr_case_id, sequence)`,

  // --- Legacy optional tracking-number verification --------------------
  //
  // Retained for compatibility with older verification clients and attempt
  // auditing. Complaint authorization is checked separately by resident
  // ownership or staff role/barangay scope; these grants do not unlock records.
  `CREATE TABLE IF NOT EXISTS complaint_access_grants (
    id TEXT PRIMARY KEY,
    session_hash TEXT NOT NULL,
    user_id TEXT NOT NULL,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL DEFAULT 'view',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE (session_hash, complaint_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_grants_session ON complaint_access_grants(session_hash)`,
  `CREATE INDEX IF NOT EXISTS idx_grants_expiry ON complaint_access_grants(expires_at)`,

  // Failed-attempt monitoring. Counted per user, not per IP: a shared barangay
  // terminal has one address for every clerk.
  `CREATE TABLE IF NOT EXISTS complaint_verification_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    attempted TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    succeeded BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_user ON complaint_verification_attempts(user_id, created_at DESC)`,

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
 * Additive migrations.
 *
 * These are what actually upgrade a live municipal database. CREATE TABLE IF
 * NOT EXISTS above is a no-op against a table that already exists, so it can
 * never add a column to one — every column introduced after a table's first
 * release has to appear here as well, or deployments created before that
 * release keep the old shape.
 *
 * That is not cosmetic. A complaints table without landmark, priority or
 * is_anonymous accepts no complaint at all: the insert names those columns,
 * so every walk-in and every online filing failed with "column … does not
 * exist", and the missing row surfaced afterwards as a not-found page. Reads
 * kept working, which made it look like a display fault.
 *
 * Rules for this list:
 *   - IF NOT EXISTS on every statement, so it is safe on every boot;
 *   - never rename or drop: an upgrade must not destroy a column that holds
 *     records somebody still needs;
 *   - a NOT NULL column added to a populated table needs a DEFAULT, which is
 *     why the backfills below are written that way.
 */
const migrations = [
  // Grouped as they were introduced, so the shape of a deployment can be read
  // off this list.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token_hash TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_expires_at TIMESTAMPTZ`,

  // Account recovery. A person who cannot sign in asks the office from the
  // public /forgot-password form; these two columns are what User Management
  // lists for the municipal office. They hold no credential: the reset itself
  // is a single-use link an administrator issues, and the account holder is the
  // only person who ever chooses the new password.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_request_note TEXT`,

  // Old rows have no trustworthy filing time; leave them null. New rows get one.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ`,
  `ALTER TABLE complaints ALTER COLUMN created_at SET DEFAULT now()`,

  // Preserve the historical reference when an operator reissues access.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS previous_tracking_number TEXT`,

  // Existing rows added by this migration stay private. The column default is
  // then enabled for future complaints without changing those older values.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS public_tracking_enabled BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE complaints ALTER COLUMN public_tracking_enabled SET DEFAULT TRUE`,

  // Old records remain unlinked: names cannot establish account ownership.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resident_user_id TEXT REFERENCES users(id) ON DELETE SET NULL`,

  // Complaint intake. Without these three the POST fails outright.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS landmark TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Normal'`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT FALSE`,
  // Persons named in the complaint, and the hearing that convenes them.
  // Hearing Scheduled is a status value, so the two hearing columns are what
  // the notice is printed from; persons_involved is what the barangay reads
  // before a hearing to know who to summon.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS persons_involved TEXT`,
  // The Yes/No/Unknown answer. NULL on older rows means "not recorded"; the
  // form writes all three values explicitly for new complaints.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS involves_others TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS hearing_at TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS hearing_where TEXT`,

  // Case management, added when assignment and resolution were built.
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_to TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_personnel_id TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resolution TEXT`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resolution_date DATE`,
  `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS rejection_reason TEXT`,

  // Legacy attachment rows may contain names only; NULL means no file exists.
  `ALTER TABLE attachments ADD COLUMN IF NOT EXISTS content BYTEA`,
  `ALTER TABLE attachments ADD COLUMN IF NOT EXISTS slot INTEGER`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_attachments_slot ON attachments(complaint_id, slot) WHERE slot IS NOT NULL`,

  // Older shared notifications have no trustworthy recipient and stay hidden.
  `ALTER TABLE notifications ADD COLUMN IF NOT EXISTS recipient_user_id TEXT REFERENCES users(id) ON DELETE CASCADE`,
  // Hearing notices can become private when an ordinary hearing is later
  // linked to a KP/IDR case. Keep the event linkage on the notice itself so
  // retroactive privacy does not depend on matching free-text messages.
  `ALTER TABLE notifications ADD COLUMN IF NOT EXISTS hearing_id TEXT`,
  `ALTER TABLE notifications ADD COLUMN IF NOT EXISTS staff_only BOOLEAN NOT NULL DEFAULT FALSE`,

  // The timeline a complaint is followed through.
  `ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT 'Resident'`,
  // BIGSERIAL also numbers pre-existing rows in their current physical order;
  // new events then have a deterministic insertion sequence even within one
  // minute or millisecond.
  `ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS entry_order BIGSERIAL`,
  `ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS hearing_id TEXT`,
  `ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS staff_only BOOLEAN NOT NULL DEFAULT FALSE`,
  `CREATE INDEX IF NOT EXISTS idx_timeline_hearing ON timeline_entries(hearing_id)`,

  // The barangay register, which the filing form depends on.
  `ALTER TABLE barangays ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE`,
  `ALTER TABLE barangays ADD COLUMN IF NOT EXISTS population INTEGER NOT NULL DEFAULT 0`,

  // KP/IDR hearings reuse the existing hearings table. These nullable links are
  // additive so ordinary complaint hearings and old databases keep working.
  `ALTER TABLE hearings ADD COLUMN IF NOT EXISTS kp_case_id TEXT REFERENCES kp_cases(id) ON DELETE SET NULL`,
  `ALTER TABLE hearings ADD COLUMN IF NOT EXISTS kp_stage TEXT`,
  `ALTER TABLE hearings ADD COLUMN IF NOT EXISTS idr_case_id TEXT REFERENCES idr_cases(id) ON DELETE SET NULL`,

  // IDR venue facts are separate from the selected deck rule so staff can
  // record the actual Council/boundary/neutral site without inventing a rule.
  `ALTER TABLE idr_cases ADD COLUMN IF NOT EXISTS venue_details JSONB NOT NULL DEFAULT '{}'::jsonb`,
];

/**
 * Columns a read or write depends on, checked on every boot.
 *
 * createSchema() is not silent about a half-upgraded database: it reports the
 * columns it expected and did not find, so first-run setup and the health check
 * can name a real problem instead of letting records fail one at a time.
 */
const requiredColumns: Array<{ table: string; column: string }> = [
  { table: "complaints", column: "created_at" },
  { table: "complaints", column: "previous_tracking_number" },
  { table: "complaints", column: "public_tracking_enabled" },
  { table: "complaints", column: "resident_user_id" },
  { table: "complaints", column: "landmark" },
  { table: "complaints", column: "priority" },
  { table: "complaints", column: "is_anonymous" },
  { table: "complaints", column: "assigned_personnel_id" },
  { table: "complaints", column: "resolution" },
  { table: "complaints", column: "rejection_reason" },
  { table: "complaints", column: "persons_involved" },
  { table: "complaints", column: "involves_others" },
  { table: "complaints", column: "hearing_at" },
  { table: "complaints", column: "hearing_where" },
  { table: "attachments", column: "content" },
  { table: "attachments", column: "slot" },
  { table: "notifications", column: "recipient_user_id" },
  { table: "notifications", column: "hearing_id" },
  { table: "notifications", column: "staff_only" },
  { table: "timeline_entries", column: "actor_role" },
  { table: "timeline_entries", column: "entry_order" },
  { table: "timeline_entries", column: "hearing_id" },
  { table: "timeline_entries", column: "staff_only" },
  { table: "users", column: "password_hash" },
  { table: "users", column: "must_change_password" },
  { table: "users", column: "last_sign_in_at" },
  { table: "users", column: "invite_token_hash" },
  { table: "users", column: "invite_expires_at" },
  // Office-assisted password recovery reads and writes these on every reset.
  // Without them in this list, a database created before that feature keeps
  // passing the health check while every attempt to set a temporary password
  // fails inside the UPDATE, and bootstrap never runs the migrations that add
  // them. The session table is required by the same reset, which signs out
  // every open device.
  { table: "users", column: "reset_requested_at" },
  { table: "users", column: "reset_request_note" },
  { table: "user_sessions", column: "token_hash" },
  { table: "user_sessions", column: "user_id" },
  { table: "complaints", column: "assigned_to" },
  { table: "complaints", column: "resolution_date" },
  { table: "barangays", column: "active" },
  { table: "barangays", column: "population" },
  { table: "system_settings", column: "key" },
  { table: "system_settings", column: "value" },
  { table: "system_settings", column: "updated_by" },
  { table: "system_settings", column: "updated_at" },
  { table: "hearings", column: "kp_case_id" },
  { table: "hearings", column: "kp_stage" },
  { table: "hearings", column: "idr_case_id" },
  { table: "idr_cases", column: "venue_details" },
];

/** Columns that should exist but do not. Empty when the schema is current. */
export async function missingColumns(): Promise<string[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = (await sql`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
    `) as Array<{ table_name: string; column_name: string }>;
    const present = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
    return requiredColumns
      .filter((c) => !present.has(`${c.table}.${c.column}`))
      .map((c) => `${c.table}.${c.column}`);
  } catch {
    return [];
  }
}

/**
 * Raised when the upgrade statements themselves did not take. The statement is
 * kept rather than the message alone, so the caller can name the real cause: a
 * migration that failed on this database reads exactly like a column that has
 * simply not been added yet if only the column list is reported, and the person
 * then re-runs setup forever against a statement that will never succeed.
 */
export class SchemaUpgradeError extends Error {
  constructor(
    readonly statement: string,
    readonly cause: unknown
  ) {
    super(
      `A schema upgrade statement failed: ${statement}. ` +
        `${cause instanceof Error ? cause.message : String(cause)}`
    );
    this.name = "SchemaUpgradeError";
  }
}

/** The message a person can act on, from an unknown thrown value. */
function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// The last statement that failed, so the thrown "schema is out of date" error
// can name the cause and not only the column it left behind.
let lastFailedStatement: string | null = null;
let lastFailedError: unknown = null;

export async function createSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  for (const statement of schemaStatements) {
    await sql.query(statement);
  }
  // Migrations run second: some of them alter tables the statements above have
  // just created for the first time, and both orders are safe.
  lastFailedStatement = null;
  lastFailedError = null;
  for (const statement of migrations) {
    try {
      await sql.query(statement);
    } catch (error) {
      lastFailedStatement = statement;
      lastFailedError = error;
      throw new SchemaUpgradeError(statement, error);
    }
  }
  const upgradeFailure =
    lastFailedStatement && lastFailedError
      ? { statement: lastFailedStatement, message: describe(lastFailedError) }
      : null;
  const missing = await missingColumns();
  if (missing.length) {
    // Loud, because every write naming one of these columns fails — and the
    // failure used to appear as a not-found page after submitting a form.
    throw new Error(
      `The database schema is out of date; missing ${missing.join(", ")}. ` +
        `Run the setup endpoint again to finish the upgrade.` +
        // When the upgrade itself was what failed, saying only "run it again"
        // sends the reader round a loop: the statement will fail the same way.
        // The cause is appended here, where every caller of createSchema sees
        // it, so the error a person reads is the one that explains the state.
        (upgradeFailure
          ? ` The upgrade statement "${upgradeFailure.statement}" failed: ${upgradeFailure.message}`
          : "")
    );
  }
}

export async function dropSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  await sql.query(`DROP TABLE IF EXISTS
    user_sessions, system_settings, ordinances, audit_trail, notifications, timeline_entries,
    access_permissions, complaint_categories, idr_hearing_events, idr_cases, referrals, kp_holidays, pangkat_members,
    lupon_members, kp_case_persons, kp_stage_events, kp_cases, kp_screenings, hearings, complaint_persons,
    complaint_access_grants, complaint_verification_attempts, actions_taken, attachments, complaints, users, personnel, barangays CASCADE`);
}