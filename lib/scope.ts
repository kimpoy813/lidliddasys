import type { Barangay, Complaint } from "./types";

/**
 * One record of "whose records are these?".
 *
 * The register and the APIs were scoped to the signed-in barangay
 * administrator's barangay, but the overview, analytics and reports pages were
 * not: the overview filtered against a hard-coded `brgy-poblacion`, so a
 * barangay administrator at Labut saw Poblacion's numbers, and the analytics
 * page counted every barangay in the municipality. Rather than repeat the
 * condition on every page, callers resolve one `ComplaintScope` and pass it to
 * every filter and sum on that page, so the figures on one screen cannot
 * disagree about whose records they are.
 */
export interface ComplaintScope {
  /** "municipal" sees every barangay; "barangay" sees exactly one. */
  kind: "municipal" | "barangay";
  /** The barangay this scope is limited to, when kind is "barangay". */
  barangayId?: string;
}

/**
 * The scope a signed-in account may see.
 *
 * A barangay administrator with no barangay assigned gets an empty scope rather
 * than the whole municipality: an unassigned account has no records of its own,
 * and widening the view to every barangay to fill the page would hand out the
 * data the assignment is supposed to grant.
 */
export function scopeFor(session: {
  role: string;
  barangayId?: string | null;
} | null): ComplaintScope {
  if (!session || session.role === "super_admin") return { kind: "municipal" };
  if (session.role === "barangay_admin" && session.barangayId) {
    return { kind: "barangay", barangayId: session.barangayId };
  }
  return { kind: "barangay", barangayId: undefined };
}

export function inScope(scope: ComplaintScope, complaint: Complaint): boolean {
  if (scope.kind === "municipal") return true;
  return Boolean(scope.barangayId) && complaint.barangayId === scope.barangayId;
}

/** The complaint records a scope may see. */
export function scopeComplaints(
  scope: ComplaintScope,
  complaints: Complaint[]
): Complaint[] {
  return scope.kind === "municipal"
    ? complaints
    : complaints.filter((c) => inScope(scope, c));
}

/**
 * The barangays a scope may read.
 *
 * Every participating barangay is a municipality-wide fact — a barangay hall
 * still needs to know which barangays take part — so the municipal list is
 * returned whole. Only the count of records filed in each is scoped.
 */
export function scopeBarangays(
  scope: ComplaintScope,
  barangays: Barangay[]
): Barangay[] {
  if (scope.kind === "municipal") return barangays;
  return barangays.filter((b) => b.id === scope.barangayId);
}

/**
 * The complaints and barangays a scope may read, in one call.
 *
 * The register needs both lists and needs them to agree: a filter listing
 * barangays whose records are not in the table is just another way of saying
 * "no records found".
 */
export function scopeComplaintsAndBarangays(
  scope: ComplaintScope,
  complaints: Complaint[],
  barangays: Barangay[]
): { complaints: Complaint[]; barangays: Barangay[] } {
  return {
    complaints: scopeComplaints(scope, complaints),
    barangays: scopeBarangays(scope, barangays),
  };
}

/** The name of the one barangay in scope, or null for the municipal office. */
export function scopeBarangayName(
  scope: ComplaintScope,
  barangays: Barangay[]
): string | null {
  if (scope.kind === "municipal") return null;
  return barangays.find((b) => b.id === scope.barangayId)?.name ?? null;
}
