import { randomUUID } from "node:crypto";
import { getSql } from "./db";
import { isRetiredBarangayId, retiredBarangayIds } from "./retired-barangays";
import { manilaNaiveTimestamp } from "./manila-date";

export interface CleanupActor {
  name: string;
  role: string;
}

export type CleanupResult =
  | { ok: true; id: string; name: string }
  | { ok: false; status: 400 | 404 | 409 | 500 | 503; error: string };

/*
 * Keep this guard in the transaction, not just in the standalone script. An
 * unfamiliar cascade must never be allowed to remove rows outside the explicit
 * cleanup scope. The keys are table|referenced table|columns|delete action.
 */
const schemaGuard = `DO $cleanup_schema$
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
      (fk.table_name || '|' || fk.referenced_table || '|' ||
       array_to_string(fk.column_names, ',') || '|' || fk.delete_action::text)
      = ANY (ARRAY[
        'public.personnel|public.barangays|barangay_id|a',
        'public.users|public.barangays|barangay_id|a',
        'public.lupon_members|public.barangays|barangay_id|a',
        'public.complaints|public.barangays|barangay_id|a',
        'public.complaints|public.users|resident_user_id|n',
        'public.complaints|public.personnel|assigned_personnel_id|a',
        'public.attachments|public.complaints|complaint_id|c',
        'public.actions_taken|public.complaints|complaint_id|c',
        'public.timeline_entries|public.complaints|complaint_id|c',
        'public.notifications|public.users|recipient_user_id|c',
        'public.notifications|public.complaints|complaint_id|n',
        'public.hearings|public.complaints|complaint_id|c',
        'public.hearings|public.barangays|barangay_id|a',
        'public.hearings|public.kp_cases|kp_case_id|n',
        'public.hearings|public.idr_cases|idr_case_id|n',
        'public.complaint_persons|public.complaints|complaint_id|c',
        'public.kp_screenings|public.complaints|complaint_id|c',
        'public.kp_screenings|public.barangays|barangay_id|a',
        'public.kp_cases|public.complaints|complaint_id|c',
        'public.kp_cases|public.barangays|barangay_id|a',
        'public.kp_stage_events|public.kp_cases|kp_case_id|c',
        'public.kp_stage_events|public.hearings|hearing_id|n',
        'public.kp_case_persons|public.kp_cases|kp_case_id|c',
        'public.kp_case_persons|public.complaint_persons|complaint_person_id|c',
        'public.pangkat_members|public.kp_cases|kp_case_id|c',
        'public.pangkat_members|public.lupon_members|lupon_member_id|c',
        'public.kp_holidays|public.barangays|barangay_id|a',
        'public.referrals|public.complaints|complaint_id|c',
        'public.referrals|public.kp_cases|kp_case_id|n',
        'public.referrals|public.barangays|barangay_id|a',
        'public.idr_cases|public.complaints|complaint_id|c',
        'public.idr_cases|public.barangays|barangay_id|a',
        'public.idr_hearing_events|public.idr_cases|idr_case_id|c',
        'public.idr_hearing_events|public.hearings|hearing_id|n',
        'public.complaint_access_grants|public.complaints|complaint_id|c',
        'public.user_sessions|public.users|user_id|c',
        'public.ordinances|public.barangays|barangay_id|a'
      ])
    ) THEN
      RAISE EXCEPTION 'Unexpected foreign key on % (%) referencing %; refusing cleanup',
        fk.table_name, fk.column_names, fk.referenced_table;
    END IF;
  END LOOP;
END
$cleanup_schema$;`;

/* Statements after the target table has been created. All use only temp-table
 * membership, so the transaction cannot broaden the target by interpolation. */
const cleanupStatements = [
  `CREATE TEMP TABLE cleanup_complaints ON COMMIT DROP AS
   SELECT id FROM complaints
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `CREATE TEMP TABLE cleanup_users ON COMMIT DROP AS
   SELECT id FROM users
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `CREATE TEMP TABLE cleanup_personnel ON COMMIT DROP AS
   SELECT id FROM personnel
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `CREATE TEMP TABLE cleanup_lupon_members ON COMMIT DROP AS
   SELECT id FROM lupon_members
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `CREATE TEMP TABLE cleanup_complaint_persons ON COMMIT DROP AS
   SELECT id FROM complaint_persons
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `CREATE TEMP TABLE cleanup_kp_cases ON COMMIT DROP AS
   SELECT id FROM kp_cases
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
      OR complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `CREATE TEMP TABLE cleanup_idr_cases ON COMMIT DROP AS
   SELECT id FROM idr_cases
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
      OR complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `CREATE TEMP TABLE cleanup_hearings ON COMMIT DROP AS
   SELECT id FROM hearings
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)
      OR complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `CREATE TEMP TABLE cleanup_referrals ON COMMIT DROP AS
   SELECT id FROM referrals
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
      OR barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `CREATE TEMP TABLE cleanup_notifications ON COMMIT DROP AS
   SELECT id FROM notifications
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
      OR recipient_user_id IN (SELECT id FROM cleanup_users)`,
  `CREATE TEMP TABLE cleanup_timeline_entries ON COMMIT DROP AS
   SELECT id FROM timeline_entries
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `CREATE TEMP TABLE cleanup_access_grants ON COMMIT DROP AS
   SELECT id FROM complaint_access_grants
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
      OR user_id IN (SELECT id FROM cleanup_users)`,
  `UPDATE complaints SET assigned_personnel_id = NULL
   WHERE assigned_personnel_id IN (SELECT id FROM cleanup_personnel)`,
  `UPDATE complaints SET resident_user_id = NULL
   WHERE resident_user_id IN (SELECT id FROM cleanup_users)`,
  `UPDATE hearings SET kp_case_id = NULL
   WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
     AND id NOT IN (SELECT id FROM cleanup_hearings)`,
  `UPDATE hearings SET idr_case_id = NULL
   WHERE idr_case_id IN (SELECT id FROM cleanup_idr_cases)
     AND id NOT IN (SELECT id FROM cleanup_hearings)`,
  `UPDATE hearings SET rescheduled_from_id = NULL
   WHERE rescheduled_from_id IN (SELECT id FROM cleanup_hearings)
     AND id NOT IN (SELECT id FROM cleanup_hearings)`,
  `UPDATE kp_stage_events SET hearing_id = NULL
   WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
     AND kp_case_id NOT IN (SELECT id FROM cleanup_kp_cases)`,
  `UPDATE idr_hearing_events SET hearing_id = NULL
   WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
     AND idr_case_id NOT IN (SELECT id FROM cleanup_idr_cases)`,
  `UPDATE referrals SET kp_case_id = NULL
   WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
     AND id NOT IN (SELECT id FROM cleanup_referrals)`,
  `UPDATE notifications SET hearing_id = NULL
   WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
     AND id NOT IN (SELECT id FROM cleanup_notifications)`,
  `UPDATE timeline_entries SET hearing_id = NULL
   WHERE hearing_id IN (SELECT id FROM cleanup_hearings)
     AND id NOT IN (SELECT id FROM cleanup_timeline_entries)`,
  `DELETE FROM kp_stage_events
   WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)`,
  `DELETE FROM idr_hearing_events
   WHERE idr_case_id IN (SELECT id FROM cleanup_idr_cases)`,
  `DELETE FROM pangkat_members
   WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
      OR lupon_member_id IN (SELECT id FROM cleanup_lupon_members)`,
  `DELETE FROM kp_case_persons
   WHERE kp_case_id IN (SELECT id FROM cleanup_kp_cases)
      OR complaint_person_id IN (SELECT id FROM cleanup_complaint_persons)`,
  `DELETE FROM notifications WHERE id IN (SELECT id FROM cleanup_notifications)`,
  `DELETE FROM timeline_entries WHERE id IN (SELECT id FROM cleanup_timeline_entries)`,
  `DELETE FROM complaint_access_grants WHERE id IN (SELECT id FROM cleanup_access_grants)`,
  `DELETE FROM complaint_verification_attempts
   WHERE user_id IN (SELECT id FROM cleanup_users)`,
  `DELETE FROM referrals WHERE id IN (SELECT id FROM cleanup_referrals)`,
  `DELETE FROM hearings WHERE id IN (SELECT id FROM cleanup_hearings)`,
  `DELETE FROM kp_screenings
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)
      OR barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `DELETE FROM kp_cases WHERE id IN (SELECT id FROM cleanup_kp_cases)`,
  `DELETE FROM idr_cases WHERE id IN (SELECT id FROM cleanup_idr_cases)`,
  `DELETE FROM lupon_members WHERE id IN (SELECT id FROM cleanup_lupon_members)`,
  `DELETE FROM kp_holidays
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `DELETE FROM ordinances
   WHERE barangay_id IN (SELECT id FROM cleanup_barangays)`,
  `DELETE FROM attachments
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `DELETE FROM actions_taken
   WHERE complaint_id IN (SELECT id FROM cleanup_complaints)`,
  `DELETE FROM complaint_persons
   WHERE id IN (SELECT id FROM cleanup_complaint_persons)`,
  `DELETE FROM complaints WHERE id IN (SELECT id FROM cleanup_complaints)`,
  `DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM cleanup_users)`,
  `DELETE FROM users WHERE id IN (SELECT id FROM cleanup_users)`,
  `DELETE FROM personnel WHERE id IN (SELECT id FROM cleanup_personnel)`,
] as const;

/**
 * Permanently remove one inactive retired barangay and its dependent records.
 * The target is locked and revalidated inside the same transaction as every
 * delete. A missing, active, renamed, or non-retired target cannot be deleted.
 */
export async function deleteRetiredBarangay(
  id: string,
  confirmedName: string,
  actor: CleanupActor,
): Promise<CleanupResult> {
  if (!isRetiredBarangayId(id)) {
    return { ok: false, status: 400, error: "This barangay is not eligible for retired-row cleanup." };
  }
  const name = confirmedName.trim();
  if (!name) {
    return { ok: false, status: 400, error: "Type the barangay name to confirm deletion." };
  }
  const sql = getSql();
  if (!sql) {
    return { ok: false, status: 503, error: "Storage is not configured." };
  }

  try {
    const existing = (await sql`
      SELECT id, name, active FROM barangays WHERE id = ${id} LIMIT 1
    `) as Array<{ id: string; name: string; active: boolean }>;
    const target = existing[0];
    if (!target) return { ok: false, status: 404, error: "Barangay not found." };
    if (target.active) {
      return { ok: false, status: 409, error: "Active barangays cannot be deleted by this cleanup." };
    }
    if (target.name !== name) {
      return { ok: false, status: 409, error: "The confirmed name does not match this barangay." };
    }

    const timestamp = manilaNaiveTimestamp();
    const results = await sql.transaction((txn) => {
      const q = (text: string, params: unknown[] = []) => txn.query(text, params);
      return [
        q(schemaGuard),
        q("SELECT id FROM barangays WHERE id = $1 FOR UPDATE", [id]),
        q(
          `CREATE TEMP TABLE cleanup_barangays ON COMMIT DROP AS
           SELECT id, name FROM barangays
           WHERE id = $1 AND active = FALSE AND name = $2
             AND id = ANY($3::text[])`,
          [id, name, retiredBarangayIds],
        ),
        ...cleanupStatements.map((statement) => q(statement)),
        q(
          `INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
           SELECT $1, $2, $3, $4, 'Delete barangay', $5, 'server', $6
           WHERE EXISTS (SELECT 1 FROM cleanup_barangays)`,
          [
            `aud-${randomUUID()}`,
            timestamp,
            actor.name,
            actor.role,
            id,
            `Deleted retired barangay ${id} (${name}) and its dependent records.`,
          ],
        ),
        q(
          `DELETE FROM barangays
           WHERE id IN (SELECT id FROM cleanup_barangays) AND active = FALSE
           RETURNING id, name`,
        ),
      ];
    });
    const deleted = results.at(-1) as Array<{ id: string; name: string }> | undefined;
    if (!deleted?.length) {
      return {
        ok: false,
        status: 409,
        error: "The barangay changed before deletion. Review it and try again.",
      };
    }
    return { ok: true, id: deleted[0].id, name: deleted[0].name };
  } catch (error) {
    console.error("Deleting a retired barangay failed:", error);
    return {
      ok: false,
      status: 500,
      error: "The barangay could not be deleted. No changes were committed; please try again.",
    };
  }
}
