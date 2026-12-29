-- BaraAction — database schema
-- Municipality of Lidlidda, Ilocos Sur
--
-- GENERATED FILE. Do not edit by hand: it is produced from lib/schema.ts by
-- `npm run schema:export`, which reads the same array `createSchema()`
-- executes at runtime. Editing this file changes nothing the application does.
--
-- Two sections, in the order the application runs them:
--   1. CREATE statements — safe on an empty database, all IF NOT EXISTS.
--   2. Upgrade statements — additive, idempotent, and safe to re-run.
--
-- Run against an empty database:  psql "$DATABASE_URL" -f db/schema.sql
-- Or simply open /setup in the running application, which runs both.

-- ===========================================================================
-- 1. Tables and indexes
-- ===========================================================================

CREATE TABLE IF NOT EXISTS barangays (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    district TEXT NOT NULL,
    captain TEXT NOT NULL,
    contact TEXT NOT NULL,
    address TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    population INTEGER NOT NULL DEFAULT 0
  );

CREATE TABLE IF NOT EXISTS personnel (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    barangay_id TEXT NOT NULL REFERENCES barangays(id),
    contact TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
  );

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'barangay_admin', 'resident')),
    barangay_id TEXT REFERENCES barangays(id),
    contact TEXT,
    address TEXT,
    created_at DATE NOT NULL DEFAULT CURRENT_DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE
  );

CREATE TABLE IF NOT EXISTS complaints (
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
  );

CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    size TEXT NOT NULL,
    content BYTEA,
    slot INTEGER,
    uploaded_at DATE NOT NULL
  );

CREATE TABLE IF NOT EXISTS actions_taken (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    personnel TEXT NOT NULL,
    remarks TEXT
  );

CREATE TABLE IF NOT EXISTS timeline_entries (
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
  );

CREATE TABLE IF NOT EXISTS notifications (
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
  );

CREATE TABLE IF NOT EXISTS audit_trail (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    details TEXT NOT NULL
  );

CREATE INDEX IF NOT EXISTS idx_complaints_barangay ON complaints(barangay_id);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);

CREATE INDEX IF NOT EXISTS idx_complaints_tracking ON complaints(tracking_number);

CREATE INDEX IF NOT EXISTS idx_timeline_complaint ON timeline_entries(complaint_id);

CREATE INDEX IF NOT EXISTS idx_actions_complaint ON actions_taken(complaint_id);

CREATE INDEX IF NOT EXISTS idx_attachments_complaint ON attachments(complaint_id);

CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_trail(timestamp DESC);

CREATE TABLE IF NOT EXISTS complaint_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

CREATE TABLE IF NOT EXISTS access_permissions (
    role TEXT NOT NULL,
    capability TEXT NOT NULL,
    allowed BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role, capability)
  );

CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value BOOLEAN NOT NULL,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

CREATE TABLE IF NOT EXISTS hearings (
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
  );

CREATE INDEX IF NOT EXISTS idx_hearings_complaint ON hearings(complaint_id);

CREATE INDEX IF NOT EXISTS idx_hearings_schedule ON hearings(barangay_id, hearing_at);

CREATE TABLE IF NOT EXISTS complaint_persons (
    id TEXT PRIMARY KEY,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    name TEXT,
    address TEXT,
    involvement TEXT NOT NULL DEFAULT 'Person complained against',
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

CREATE INDEX IF NOT EXISTS idx_persons_complaint ON complaint_persons(complaint_id);

CREATE TABLE IF NOT EXISTS kp_screenings (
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
  );

CREATE INDEX IF NOT EXISTS idx_kp_screenings_barangay ON kp_screenings(barangay_id);

CREATE TABLE IF NOT EXISTS kp_cases (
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
  );

CREATE INDEX IF NOT EXISTS idx_kp_cases_barangay ON kp_cases(barangay_id);

CREATE INDEX IF NOT EXISTS idx_kp_cases_filed ON kp_cases(filed_date);

CREATE TABLE IF NOT EXISTS kp_stage_events (
    id TEXT PRIMARY KEY,
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    hearing_id TEXT REFERENCES hearings(id) ON DELETE SET NULL,
    stage TEXT NOT NULL,
    event_date DATE NOT NULL,
    title TEXT NOT NULL,
    notes TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

CREATE INDEX IF NOT EXISTS idx_kp_stage_events_case ON kp_stage_events(kp_case_id, event_date);

CREATE TABLE IF NOT EXISTS kp_case_persons (
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    complaint_person_id TEXT NOT NULL REFERENCES complaint_persons(id) ON DELETE CASCADE,
    side TEXT NOT NULL CHECK (side IN ('Complainant', 'Respondent')),
    PRIMARY KEY (kp_case_id, complaint_person_id)
  );

CREATE INDEX IF NOT EXISTS idx_kp_case_persons_case ON kp_case_persons(kp_case_id);

CREATE TABLE IF NOT EXISTS lupon_members (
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
  );

CREATE INDEX IF NOT EXISTS idx_lupon_members_barangay ON lupon_members(barangay_id, active);

CREATE TABLE IF NOT EXISTS pangkat_members (
    id TEXT PRIMARY KEY,
    kp_case_id TEXT NOT NULL REFERENCES kp_cases(id) ON DELETE CASCADE,
    lupon_member_id TEXT NOT NULL REFERENCES lupon_members(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'Member',
    selection_date DATE NOT NULL,
    created_by TEXT NOT NULL,
    UNIQUE (kp_case_id, lupon_member_id)
  );

CREATE INDEX IF NOT EXISTS idx_pangkat_members_case ON pangkat_members(kp_case_id);

CREATE TABLE IF NOT EXISTS kp_holidays (
    id TEXT PRIMARY KEY,
    holiday_date DATE NOT NULL,
    name TEXT NOT NULL,
    barangay_id TEXT REFERENCES barangays(id),
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

CREATE INDEX IF NOT EXISTS idx_kp_holidays_date ON kp_holidays(holiday_date);

CREATE TABLE IF NOT EXISTS referrals (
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
  );

CREATE INDEX IF NOT EXISTS idx_referrals_barangay ON referrals(barangay_id);

CREATE INDEX IF NOT EXISTS idx_referrals_follow_up ON referrals(follow_up_date);

CREATE TABLE IF NOT EXISTS idr_cases (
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
  );

CREATE INDEX IF NOT EXISTS idx_idr_cases_barangay ON idr_cases(barangay_id);

CREATE TABLE IF NOT EXISTS idr_hearing_events (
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
  );

CREATE INDEX IF NOT EXISTS idx_idr_events_case ON idr_hearing_events(idr_case_id, sequence);

CREATE TABLE IF NOT EXISTS complaint_access_grants (
    id TEXT PRIMARY KEY,
    session_hash TEXT NOT NULL,
    user_id TEXT NOT NULL,
    complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL DEFAULT 'view',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE (session_hash, complaint_id)
  );

CREATE INDEX IF NOT EXISTS idx_grants_session ON complaint_access_grants(session_hash);

CREATE INDEX IF NOT EXISTS idx_grants_expiry ON complaint_access_grants(expires_at);

CREATE TABLE IF NOT EXISTS complaint_verification_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    attempted TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    succeeded BOOLEAN NOT NULL DEFAULT FALSE
  );

CREATE INDEX IF NOT EXISTS idx_attempts_user ON complaint_verification_attempts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
  );

CREATE TABLE IF NOT EXISTS ordinances (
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
  );

CREATE INDEX IF NOT EXISTS idx_ordinances_barangay ON ordinances(barangay_id);

CREATE INDEX IF NOT EXISTS idx_ordinances_status ON ordinances(status);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON user_sessions(expires_at);


-- ===========================================================================
-- 2. Additive upgrades (idempotent)
-- ===========================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;

ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token_hash TEXT;

ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_expires_at TIMESTAMPTZ;

ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ;

ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_request_note TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;

ALTER TABLE complaints ALTER COLUMN created_at SET DEFAULT now();

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS previous_tracking_number TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS public_tracking_enabled BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE complaints ALTER COLUMN public_tracking_enabled SET DEFAULT TRUE;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resident_user_id TEXT REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS landmark TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Normal';

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS persons_involved TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS involves_others TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS hearing_at TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS hearing_where TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_to TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_personnel_id TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resolution TEXT;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resolution_date DATE;

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE attachments ADD COLUMN IF NOT EXISTS content BYTEA;

ALTER TABLE attachments ADD COLUMN IF NOT EXISTS slot INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS idx_attachments_slot ON attachments(complaint_id, slot) WHERE slot IS NOT NULL;

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS recipient_user_id TEXT REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS hearing_id TEXT;

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS staff_only BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT 'Resident';

ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS entry_order BIGSERIAL;

ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS hearing_id TEXT;

ALTER TABLE timeline_entries ADD COLUMN IF NOT EXISTS staff_only BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_timeline_hearing ON timeline_entries(hearing_id);

ALTER TABLE barangays ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE barangays ADD COLUMN IF NOT EXISTS population INTEGER NOT NULL DEFAULT 0;

ALTER TABLE hearings ADD COLUMN IF NOT EXISTS kp_case_id TEXT REFERENCES kp_cases(id) ON DELETE SET NULL;

ALTER TABLE hearings ADD COLUMN IF NOT EXISTS kp_stage TEXT;

ALTER TABLE hearings ADD COLUMN IF NOT EXISTS idr_case_id TEXT REFERENCES idr_cases(id) ON DELETE SET NULL;

ALTER TABLE idr_cases ADD COLUMN IF NOT EXISTS venue_details JSONB NOT NULL DEFAULT '{}'::jsonb;

