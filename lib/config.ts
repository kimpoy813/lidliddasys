import { getSql } from "@/lib/db";
import type { Role } from "@/lib/types";
import {
  CAPABILITIES,
  ROLES,
  defaultCapability,
  type CapabilityKey,
  type PermissionRow,
} from "@/lib/capabilities";

// Re-exported so existing imports of `@/lib/config` keep working, while client
// components can import the pure declarations from `@/lib/capabilities`.
export { CAPABILITIES, ROLES, ROLE_LABELS, defaultCapability } from "@/lib/capabilities";
export type { CapabilityKey, PermissionRow } from "@/lib/capabilities";

/**
 * System configuration (spec §8, §9).
 *
 * Two small tables the municipality owns, so an office can add a complaint
 * category or narrow what a role may do without a code change:
 *
 *   - complaint categories — what a complainant may pick from;
 *   - access permissions   — a role → capability matrix.
 *
 * What this deliberately is *not*: personnel assignment, departmental routing,
 * or extra roles. The spec forbids all three, and a permission matrix that
 * quietly grew a "can assign to officer" switch would be the first half of a
 * workflow the municipality did not ask for. The capabilities below are things
 * the three existing roles either do or do not get to do.
 */

export async function getPermissions(): Promise<PermissionRow[]> {
  const sql = getSql();
  const stored = new Map<string, boolean>();
  if (sql) {
    try {
      const rows = (await sql.query(
        `SELECT role, capability, allowed FROM access_permissions`
      )) as Array<{ role: string; capability: string; allowed: boolean }>;
      for (const row of rows) {
        stored.set(`${row.role}:${row.capability}`, Boolean(row.allowed));
      }
    } catch {
      // A database that has not run the upgrade yet behaves as default.
    }
  }

  const out: PermissionRow[] = [];
  for (const role of ROLES) {
    for (const capability of CAPABILITIES) {
      out.push({
        role,
        capability: capability.key,
        allowed: stored.get(`${role}:${capability.key}`) ?? defaultCapability(role, capability.key),
      });
    }
  }
  return out;
}

/**
 * Whether a role may do something, right now.
 *
 * Used by the guard on the behaviour that can be switched off. A capability
 * with no row falls back to the default, which is why disabling one is an
 * explicit act rather than an accident of a half-migrated database.
 */
export async function isAllowed(role: Role, capability: CapabilityKey): Promise<boolean> {
  const sql = getSql();
  if (!sql) return defaultCapability(role, capability);
  try {
    const rows = (await sql.query(
      `SELECT allowed FROM access_permissions WHERE role = $1 AND capability = $2`,
      [role, capability]
    )) as Array<{ allowed: boolean }>;
    if (rows[0]) return Boolean(rows[0].allowed);
    return defaultCapability(role, capability);
  } catch {
    return defaultCapability(role, capability);
  }
}

export async function setPermission(
  role: Role,
  capability: CapabilityKey,
  allowed: boolean,
  updatedBy: string
): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("The database is unavailable.");
  await sql.query(
    `INSERT INTO access_permissions (role, capability, allowed, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (role, capability)
     DO UPDATE SET allowed = EXCLUDED.allowed, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [role, capability, allowed, updatedBy]
  );
}

// --- Complaint categories ---------------------------------------------------

export interface ComplaintCategory {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  sortOrder: number;
}

/** The original ten, used when the table is empty or unreachable. */
const FALLBACK_CATEGORIES = [
  "Road and Drainage",
  "Waste Management",
  "Street Lighting",
  "Water Supply",
  "Public Safety",
  "Noise and Nuisance",
  "Sanitation",
  "Public Infrastructure",
  "Animal Control",
  "Other",
];

const DEFAULT_DESCRIPTIONS: Record<string, string> = {
  "Road and Drainage": "Damaged roads, clogged canals, flooding",
  "Waste Management": "Uncollected garbage, illegal dumping, burning",
  "Street Lighting": "Dark or broken street lamps",
  "Water Supply": "Interrupted or unsafe water service",
  "Public Safety": "Hazards, unsafe structures, stray animals on roads",
  "Noise and Nuisance": "Loud music, karaoke, disruptive neighbours",
  Sanitation: "Unsanitary conditions, pests, open sewage",
  "Public Infrastructure": "Damaged public buildings, fences, and facilities",
  "Animal Control": "Stray or aggressive animals",
  Other: "Anything that does not fit the categories above",
};

export async function getCategories(includeInactive = false): Promise<ComplaintCategory[]> {
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql.query(
        `SELECT id, name, description, active, sort_order
           FROM complaint_categories
          ${includeInactive ? "" : "WHERE active = TRUE"}
          ORDER BY sort_order ASC, name ASC`
      )) as Array<{
        id: string;
        name: string;
        description: string | null;
        active: boolean;
        sort_order: number;
      }>;
      if (rows.length) {
        return rows.map((row) => ({
          id: String(row.id),
          name: row.name,
          description: row.description ?? undefined,
          active: Boolean(row.active),
          sortOrder: Number(row.sort_order) || 0,
        }));
      }
    } catch {
      // fall through to the built-in list
    }
  }
  return FALLBACK_CATEGORIES.map((name, index) => ({
    id: `cat-${index}`,
    name,
    description: DEFAULT_DESCRIPTIONS[name],
    active: true,
    sortOrder: index,
  }));
}

/** Names only — what the filing form and the validator need. */
export async function getCategoryNames(): Promise<string[]> {
  const categories = await getCategories();
  return categories.map((category) => category.name);
}

/**
 * Seeds the table from the built-in list on first setup.
 *
 * `ON CONFLICT DO NOTHING` on the name: re-running setup must not undo an
 * administrator's rename, and must not resurrect a category they deactivated.
 */
export async function seedCategories(): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  for (const [index, name] of FALLBACK_CATEGORIES.entries()) {
    await sql.query(
      `INSERT INTO complaint_categories (id, name, description, active, sort_order)
       VALUES ($1, $2, $3, TRUE, $4)
       ON CONFLICT (name) DO NOTHING`,
      [`cat-${index + 1}`, name, DEFAULT_DESCRIPTIONS[name] ?? null, index]
    );
  }
}
