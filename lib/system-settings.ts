import { ensureDatabaseReady } from "@/lib/bootstrap";
import { getSql } from "@/lib/db";

export const INTERFACE_TRANSLATIONS_SETTING = "interface_translations_enabled";
export const DEFAULT_INTERFACE_TRANSLATIONS_ENABLED = true;

/**
 * Global interface-language switch. If the setting is missing or the database
 * is unavailable, keep the feature enabled so a storage problem does not
 * silently remove a visitor's language choice.
 */
export async function getInterfaceTranslationsEnabled(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return DEFAULT_INTERFACE_TRANSLATIONS_ENABLED;

  const read = async () => {
    const rows = (await sql.query(
      `SELECT value FROM system_settings WHERE key = $1 LIMIT 1`,
      [INTERFACE_TRANSLATIONS_SETTING],
    )) as Array<{ value: boolean }>;
    return rows[0] ? Boolean(rows[0].value) : DEFAULT_INTERFACE_TRANSLATIONS_ENABLED;
  };

  try {
    return await read();
  } catch {
    // Existing installations create the new table through the normal lazy
    // schema upgrade. Retry once after that path, without bootstrapping the
    // rest of the database on every ordinary page request.
    if (!(await ensureDatabaseReady())) return DEFAULT_INTERFACE_TRANSLATIONS_ENABLED;
    try {
      return await read();
    } catch {
      return DEFAULT_INTERFACE_TRANSLATIONS_ENABLED;
    }
  }
}

/** Persist the municipality-wide language feature switch. */
export async function setInterfaceTranslationsEnabled(
  enabled: boolean,
  updatedBy: string,
): Promise<void> {
  const sql = getSql();
  if (!sql || !(await ensureDatabaseReady())) {
    throw new Error("The database is unavailable.");
  }

  await sql.query(
    `INSERT INTO system_settings (key, value, updated_by, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (key)
     DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [INTERFACE_TRANSLATIONS_SETTING, enabled, updatedBy],
  );
}
