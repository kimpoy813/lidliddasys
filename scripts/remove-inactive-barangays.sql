-- Deliberate cleanup for the seven retired legacy barangay IDs.
--
-- Run only with an explicit operator confirmation; see the companion shell
-- wrapper. Only rows that are inactive at execution time are targets. Active
-- canonical barangays and unrelated records are not targets.
--
-- All work is one transaction, so a foreign-key or other error rolls back every
-- deletion. The schema guard below refuses unfamiliar foreign keys rather than
-- allowing an unknown cascade to affect data outside this cleanup.
--
-- Target-owned complaints, accounts, personnel, KP/IDR cases, hearings,
-- referrals, ordinances, and their dependent rows are deleted. An active
-- complaint or other active-barangay parent is preserved when it merely has a
-- secondary link to a target row; nullable obsolete links are cleared instead.

BEGIN;

-- Refuse an unexpected foreign key before changing any rows. The allowlist is
-- intentionally explicit: a live schema with additional dependencies needs
-- review, not an automatic cascade through this script.
DO $cleanup_schema$
DECLARE
  fk record;
BEGIN
  FOR fk IN
    SELECT
      source_ns.nspname || '.' || source.relname AS table_name,
      target_ns.nspname || '.' || target.relname AS referenced_table,
      array_agg(attribute.attname::text ORDER BY key.ord) AS column_names,
      constraint_row.confdeltype AS delete_action
    FROM pg_constraint constraint_row
    JOIN pg_class source ON source.oid = constraint_row.conrelid
    JOIN pg_namespace source_ns ON source_ns.oid = source.relnamespace
    JOIN pg_class target ON target.oid = constraint_row.confrelid
    JOIN pg_namespace target_ns ON target_ns.oid = target.relnamespace
    CROSS JOIN LATERAL unnest(constraint_row.conkey) WITH ORDINALITY AS key(attnum, ord)
    JOIN pg_attribute attribute
      ON attribute.attrelid = source.oid
     AND attribute.attnum = key.attnum
    WHERE constraint_row.contype = 'f'
      AND (source_ns.nspname = 'public' OR target_ns.nspname = 'public')
    GROUP BY
      constraint_row.oid,
      source_ns.nspname,
      source.relname,
      target_ns.nspname,
      target.relname,
      constraint_row.confdeltype
  LOOP
    IF NOT (
      (fk.table_name = 'public.personnel' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.users' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.lupon_members' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.complaints' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.complaints' AND fk.referenced_table = 'public.users' AND fk.column_names = ARRAY['resident_user_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.complaints' AND fk.referenced_table = 'public.personnel' AND fk.column_names = ARRAY['assigned_personnel_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.attachments' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.actions_taken' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.timeline_entries' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.notifications' AND fk.referenced_table = 'public.users' AND fk.column_names = ARRAY['recipient_user_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.notifications' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.hearings' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.hearings' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.hearings' AND fk.referenced_table = 'public.kp_cases' AND fk.column_names = ARRAY['kp_case_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.hearings' AND fk.referenced_table = 'public.idr_cases' AND fk.column_names = ARRAY['idr_case_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.complaint_persons' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_screenings' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_screenings' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.kp_cases' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_cases' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.kp_stage_events' AND fk.referenced_table = 'public.kp_cases' AND fk.column_names = ARRAY['kp_case_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_stage_events' AND fk.referenced_table = 'public.hearings' AND fk.column_names = ARRAY['hearing_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.kp_case_persons' AND fk.referenced_table = 'public.kp_cases' AND fk.column_names = ARRAY['kp_case_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_case_persons' AND fk.referenced_table = 'public.complaint_persons' AND fk.column_names = ARRAY['complaint_person_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.pangkat_members' AND fk.referenced_table = 'public.kp_cases' AND fk.column_names = ARRAY['kp_case_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.pangkat_members' AND fk.referenced_table = 'public.lupon_members' AND fk.column_names = ARRAY['lupon_member_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.kp_holidays' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.referrals' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.referrals' AND fk.referenced_table = 'public.kp_cases' AND fk.column_names = ARRAY['kp_case_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.referrals' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.idr_cases' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.idr_cases' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a') OR
      (fk.table_name = 'public.idr_hearing_events' AND fk.referenced_table = 'public.idr_cases' AND fk.column_names = ARRAY['idr_case_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.idr_hearing_events' AND fk.referenced_table = 'public.hearings' AND fk.column_names = ARRAY['hearing_id'] AND fk.delete_action = 'n') OR
      (fk.table_name = 'public.complaint_access_grants' AND fk.referenced_table = 'public.complaints' AND fk.column_names = ARRAY['complaint_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.user_sessions' AND fk.referenced_table = 'public.users' AND fk.column_names = ARRAY['user_id'] AND fk.delete_action = 'c') OR
      (fk.table_name = 'public.ordinances' AND fk.referenced_table = 'public.barangays' AND fk.column_names = ARRAY['barangay_id'] AND fk.delete_action = 'a')
    ) THEN
      RAISE EXCEPTION 'Unexpected foreign key on %.% referencing % (%) with delete action %; refusing cleanup',
        fk.table_name,
        fk.column_names,
        fk.referenced_table,
        fk.column_names,
        fk.delete_action;
    END IF;
  END LOOP;
END
$cleanup_schema$;

CREATE TEMP TABLE cleanup_barangays ON COMMIT DROP AS
SELECT id, name
FROM barangays
WHERE active = FALSE
  AND id IN (
    'brgy-poblacion',
    'brgy-santo-tomas',
    'brgy-carasi',
    'brgy-luquip',
    'brgy-mameltac',
    'brgy-namatting',
    'brgy-angad'
  );

CREATE TEMP TABLE cleanup_complaints ON COMMIT DROP AS
SELECT id
FROM complaints
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

CREATE TEMP TABLE cleanup_users ON COMMIT DROP AS
SELECT id
FROM users
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

CREATE TEMP TABLE cleanup_personnel ON COMMIT DROP AS
SELECT id
FROM personnel
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

CREATE TEMP TABLE cleanup_lupon_members ON COMMIT DROP AS
SELECT id
FROM lupon_members
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

CREATE TEMP TABLE cleanup_complaint_persons ON COMMIT DROP AS
SELECT id
FROM complaint_persons
WHERE complaint_id IN (SELECT id FROM cleanup_complaints);

-- A case owned by a target complaint is in scope even if its barangay column
-- was incorrectly left on an active barangay. The reverse is also true: a
-- target-barangay case is in scope even when its complaint is active.
CREATE TEMP TABLE cleanup_kp_cases ON COMMIT DROP AS
SELECT id
FROM kp_cases
WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
   OR complaint_id IN (SELECT id FROM cleanup_complaints);

CREATE TEMP TABLE cleanup_idr_cases ON COMMIT DROP AS
SELECT id
FROM idr_cases
WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
   OR complaint_id IN (SELECT id FROM cleanup_complaints);

-- Only hearings directly owned by a target complaint or barangay are deleted.
-- A hearing owned by an active complaint survives a secondary KP/IDR link;
-- that link is cleared below instead of deleting the active complaint history.
CREATE TEMP TABLE cleanup_hearings ON COMMIT DROP AS
SELECT id
FROM hearings
WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
   OR complaint_id IN (SELECT id FROM cleanup_complaints);

CREATE TEMP TABLE cleanup_referrals ON COMMIT DROP AS
SELECT id
FROM referrals
WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
   OR barangay_id IN (SELECT id FROM cleanup_barangays);

CREATE TEMP TABLE cleanup_notifications ON COMMIT DROP AS
SELECT id
FROM notifications
WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
   OR recipient_user_id IN (SELECT id FROM cleanup_users);

CREATE TEMP TABLE cleanup_timeline_entries ON COMMIT DROP AS
SELECT id
FROM timeline_entries
WHERE complaint_id IN (SELECT id FROM cleanup_complaints);

CREATE TEMP TABLE cleanup_access_grants ON COMMIT DROP AS
SELECT id
FROM complaint_access_grants
WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
   OR user_id IN (SELECT id FROM cleanup_users);

-- Clear secondary references on rows that remain in the active scope. These
-- updates preserve unrelated active parent records while removing dangling
-- references to rows that are about to be deleted.
UPDATE complaints
SET assigned_personnel_id = NULL
WHERE assigned_personnel_id IN (SELECT id FROM cleanup_personnel);

UPDATE complaints
SET resident_user_id = NULL
WHERE resident_user_id IN (SELECT id FROM cleanup_users);

UPDATE hearings
SET kp_case_id = NULL
WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
  AND id NOT IN (SELECT id FROM cleanup_hearings);

UPDATE hearings
SET idr_case_id = NULL
WHERE idr_case_id IN (SELECT id FROM cleanup_idr_cases)
  AND id NOT IN (SELECT id FROM cleanup_hearings);

UPDATE hearings
SET rescheduled_from_id = NULL
WHERE rescheduled_from_id IN (SELECT id FROM cleanup_hearings)
  AND id NOT IN (SELECT id FROM cleanup_hearings);

UPDATE kp_stage_events
SET hearing_id = NULL
WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
  AND kp_case_id NOT IN (SELECT id FROM cleanup_kp_cases);

UPDATE idr_hearing_events
SET hearing_id = NULL
WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
  AND idr_case_id NOT IN (SELECT id FROM cleanup_idr_cases);

UPDATE referrals
SET kp_case_id = NULL
WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
  AND id NOT IN (SELECT id FROM cleanup_referrals);

UPDATE notifications
SET hearing_id = NULL
WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
  AND id NOT IN (SELECT id FROM cleanup_notifications);

UPDATE timeline_entries
SET hearing_id = NULL
WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
  AND id NOT IN (SELECT id FROM cleanup_timeline_entries);

-- Remove join rows and other children before their parents. Explicit deletes
-- make the intended scope reviewable; existing cascades remain as a backstop.
DELETE FROM kp_stage_events
WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases);

DELETE FROM idr_hearing_events
WHERE idr_case_id IN (SELECT id FROM cleanup_idr_cases);

DELETE FROM pangkat_members
WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
   OR lupon_member_id IN (SELECT id FROM cleanup_lupon_members);

DELETE FROM kp_case_persons
WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
   OR complaint_person_id IN (SELECT id FROM cleanup_complaint_persons);

DELETE FROM notifications
WHERE id IN (SELECT id FROM cleanup_notifications);

DELETE FROM timeline_entries
WHERE id IN (SELECT id FROM cleanup_timeline_entries);

DELETE FROM complaint_access_grants
WHERE id IN (SELECT id FROM cleanup_access_grants);

DELETE FROM complaint_verification_attempts
WHERE user_id IN (SELECT id FROM cleanup_users);

DELETE FROM referrals
WHERE id IN (SELECT id FROM cleanup_referrals);

DELETE FROM hearings
WHERE id IN (SELECT id FROM cleanup_hearings);

DELETE FROM kp_screenings
WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
   OR barangay_id IN (SELECT id FROM cleanup_barangays);

DELETE FROM kp_cases
WHERE id IN (SELECT id FROM cleanup_kp_cases);

DELETE FROM idr_cases
WHERE id IN (SELECT id FROM cleanup_idr_cases);

DELETE FROM lupon_members
WHERE id IN (SELECT id FROM cleanup_lupon_members);

DELETE FROM kp_holidays
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

DELETE FROM ordinances
WHERE barangay_id IN (SELECT id FROM cleanup_barangays);

DELETE FROM attachments
WHERE complaint_id IN (SELECT id FROM cleanup_complaints);

DELETE FROM actions_taken
WHERE complaint_id IN (SELECT id FROM cleanup_complaints);

DELETE FROM complaint_persons
WHERE id IN (SELECT id FROM cleanup_complaint_persons);

DELETE FROM complaints
WHERE id IN (SELECT id FROM cleanup_complaints);

DELETE FROM user_sessions
WHERE user_id IN (SELECT id FROM cleanup_users);

DELETE FROM users
WHERE id IN (SELECT id FROM cleanup_users);

DELETE FROM personnel
WHERE id IN (SELECT id FROM cleanup_personnel);

DELETE FROM barangays
WHERE id IN (SELECT id FROM cleanup_barangays);

COMMIT;
