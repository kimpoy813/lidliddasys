import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { KP_EXCLUSIONS, evaluateKpScreening, type KpScreeningConditions } from "@/lib/kp";
import { getKpCaseForComplaint } from "@/lib/kp-repository";
import { jsonBody, KP_NO_STORE, requireKpCapability, scopedComplaint, kpDeny } from "@/lib/kp-api";

export const dynamic = "force-dynamic";

const allowedIds = new Set<string>(KP_EXCLUSIONS.map((rule) => rule.id));

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireKpCapability("manage_kp_cases");
  if ("response" in guarded) return guarded.response;
  const { id } = await params;
  if (!isDatabaseConfigured()) return kpDeny(503, "The database is unavailable.");
  let body: Record<string, unknown>;
  try {
    body = jsonBody(await request.json());
  } catch {
    return kpDeny(400, "Invalid request body.");
  }
  const sql = getSql()!;
  const scoped = await scopedComplaint(sql, id, guarded.session);
  if ("response" in scoped) return scoped.response;
  if (await getKpCaseForComplaint(id)) {
    return kpDeny(409, "A KP case is already open for this complaint.");
  }
  if (body.staffAttested !== true) {
    return kpDeny(400, "Staff must attest to the complete covered/excluded checklist.");
  }
  const rawConditions = jsonBody(body.conditions);
  const conditions: KpScreeningConditions = {};
  for (const [key, value] of Object.entries(rawConditions)) {
    if (allowedIds.has(key) && value === true) conditions[key as keyof KpScreeningConditions] = true;
  }
  const rawExceptions = jsonBody(body.exceptions);
  const exceptions: { differentMunicipalities?: boolean; realPropertyDifferentMunicipalities?: boolean } = {};
  for (const key of ["differentMunicipalities", "realPropertyDifferentMunicipalities"] as const) {
    if (rawExceptions[key] === true) exceptions[key] = true;
  }
  const result = evaluateKpScreening({
    sameMunicipality: typeof body.sameMunicipality === "boolean" ? body.sameMunicipality : undefined,
    conditions,
    exceptions,
    staffAttested: true,
  });
  const codes = result.exclusions.map((rule) => rule.id);
  const timestamp = new Date().toISOString();
  try {
    // Only checklist codes are persisted. In particular, no complaint narrative,
    // respondent name, or sensitive details are accepted by this endpoint.
    await sql.query(
      `WITH saved AS (
         INSERT INTO kp_screenings (
           complaint_id, barangay_id, covered, sensitive, exclusion_codes, staff_attested,
           attested_at, created_by, created_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5::jsonb, TRUE, $6, $7, NOW(), NOW())
         ON CONFLICT (complaint_id) DO UPDATE SET
           barangay_id = EXCLUDED.barangay_id, covered = EXCLUDED.covered,
           sensitive = EXCLUDED.sensitive, exclusion_codes = EXCLUDED.exclusion_codes,
           staff_attested = TRUE, attested_at = EXCLUDED.attested_at, updated_at = NOW()
         RETURNING complaint_id
       ), audited AS (
         INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
         SELECT $8, $9, $10, $11, 'Screen KP complaint', $12, 'server', $13
         FROM saved RETURNING id
       ) SELECT complaint_id FROM saved`,
      [
        id,
        scoped.complaint.barangay_id,
        result.covered,
        result.sensitive,
        JSON.stringify(codes),
        timestamp,
        guarded.session.userId,
        `scr-${crypto.randomUUID()}`,
        timestamp.slice(0, 16).replace("T", " "),
        guarded.session.name,
        guarded.session.role,
        scoped.complaint.tracking_number,
        `Covered: ${result.covered}; sensitive: ${result.sensitive}; exclusion codes: ${codes.join(",") || "none"}`,
      ]
    );
    return NextResponse.json(
      {
        ok: true,
        screening: {
          complaintId: id,
          barangayId: scoped.complaint.barangay_id,
          covered: result.covered,
          sensitive: result.sensitive,
          exclusionCodes: codes,
          staffAttested: true,
        },
        canOpen: result.canOpen,
        referralRequired: result.referralRequired,
        exclusions: result.exclusions,
      },
      { headers: KP_NO_STORE }
    );
  } catch (error) {
    console.error("KP screening failed:", error);
    return kpDeny(500, "The screening could not be saved.");
  }
}
