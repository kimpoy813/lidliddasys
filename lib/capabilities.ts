/**
 * The role capability model — data only, no database import.
 *
 * This lives on its own because the permission matrix is a client component and
 * the rest of `lib/config.ts` reaches for the SQL driver. Importing the driver
 * into a client bundle fails the build, and the honest fix is to keep the
 * declaration of *what* a capability is separate from the code that reads
 * whether it is switched on.
 */
import type { Role } from "@/lib/types";

export const CAPABILITIES = [
  {
    key: "file_complaint",
    label: "File a complaint",
    description: "Submit an online complaint and receive a tracking number.",
    roles: ["resident"] as const,
  },
  {
    key: "record_walk_in",
    label: "Record a walk-in complaint",
    description: "File on behalf of a complainant who came to the office in person.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "change_status",
    label: "Change complaint status",
    description: "Move a complaint through Submitted, Under Review, In Progress, Resolved.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "schedule_hearing",
    label: "Schedule hearings",
    description: "Call, move, record, and cancel hearings on a complaint.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "manage_kp_cases",
    label: "Manage KP cases",
    description: "Screen, open, and update Katarungang Pambarangay case records.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "manage_lupon",
    label: "Maintain Lupon roster",
    description: "Maintain barangay Lupon roster data and Pangkat selections without creating accounts.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "manage_idr",
    label: "Manage IDR records",
    description: "Record Indigenous Dispute Resolution community hearings and elder-decided dispositions.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "manage_referrals",
    label: "Manage referrals",
    description: "Record referral destinations, responses, follow-up, and optional client satisfaction survey.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "manage_kp_settings",
    label: "Configure KP holidays",
    description: "Maintain municipality or barangay holidays used for advisory working-day dates.",
    roles: ["super_admin"] as const,
  },
  {
    key: "manage_ordinances",
    label: "Manage ordinances",
    description: "Draft, approve, and repeal the ordinance reference list.",
    roles: ["super_admin"] as const,
  },
  {
    key: "manage_users",
    label: "Manage accounts",
    description: "Invite administrators and residents, and deactivate accounts.",
    roles: ["super_admin"] as const,
  },
  {
    key: "export_reports",
    label: "Download reports and exports",
    description: "Export complaint records and report figures as CSV or PDF.",
    roles: ["barangay_admin", "super_admin"] as const,
  },
  {
    key: "view_audit_trail",
    label: "Read the audit trail",
    description: "Review the record of who did what, and when.",
    roles: ["super_admin"] as const,
  },
] as const;

export type CapabilityKey = (typeof CAPABILITIES)[number]["key"];

export const ROLES: Role[] = ["super_admin", "barangay_admin", "resident"];

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Administrator",
  barangay_admin: "Barangay Administrator",
  resident: "Resident",
};

/**
 * What each role may do when nobody has configured anything.
 *
 * These are the current, working rules. Reading the matrix returns these for
 * any cell with no row, so an empty new table cannot accidentally grant
 * everything — and an upgrade on a live database changes nothing until an
 * administrator deliberately flips a switch.
 */
export function defaultCapability(role: Role, capability: CapabilityKey): boolean {
  const entry = CAPABILITIES.find((c) => c.key === capability);
  if (!entry) return false;
  return (entry.roles as readonly string[]).includes(role);
}

export interface PermissionRow {
  role: Role;
  capability: CapabilityKey;
  allowed: boolean;
}

