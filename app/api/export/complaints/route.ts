import { NextResponse } from "next/server";
import { getComplaints } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { csvResponse, csvRow } from "@/lib/csv";
import { manilaToday } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

/**
 * Complaint register export. Staff only — a CSV of every complaint contains the
 * same personal data as the records themselves, so it must not be downloadable
 * without a session.
 */
export async function GET(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

  // Downloading records is a switch the municipal office owns (spec §8). With
  // no stored row this is the role default, which is allowed for both staff
  // roles, so an upgraded deployment behaves exactly as before.
  if (!(await isAllowed(guarded.session.role, "export_reports"))) {
    return NextResponse.json(
      { ok: false, error: "Downloading records is switched off for your role in Admin → Permissions." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const barangayId = url.searchParams.get("barangayId");
  const status = url.searchParams.get("status");
  const ids = url.searchParams.get("ids");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  let complaints: Awaited<ReturnType<typeof getComplaints>>;
  try {
    complaints = await getComplaints({ barangayId: guarded.session.role === "barangay_admin" ? guarded.session.barangayId ?? "" : undefined, strict: true });
  } catch {
    return new Response("Complaint records could not be read. Please try again.", { status: 503 });
  }
  if (guarded.session.role === "barangay_admin") {
    complaints = complaints.filter((c) => c.barangayId === guarded.session.barangayId);
  }
  if (barangayId) complaints = complaints.filter((c) => c.barangayId === barangayId);
  if (status) complaints = complaints.filter((c) => c.status === status);
  if (from) complaints = complaints.filter((c) => c.dateFiled >= from);
  if (to) complaints = complaints.filter((c) => c.dateFiled <= to);
  if (ids) {
    const wanted = new Set(ids.split(",").map((v) => v.trim()).filter(Boolean));
    complaints = complaints.filter((c) => wanted.has(c.id));
    // The register was filtered to the signed-in staff member's role scope
    // above. A tracking-number grant is not an additional opening or export
    // requirement for records already in that scope.
  }

  const rows = [
    csvRow([
      "Tracking number",
      "Title",
      "Category",
      "Status",
      "Channel",
      "Date filed",
      "Last updated",
      "Barangay ID",
      "Complainant",
      "Contact",
      "Address",
      "Incident date",
      "Incident location",
      "Persons involved",
      "Hearing",
      "Priority",
      "Resolution",
    ]),
    ...complaints.map((c) =>
      csvRow([
        c.trackingNumber,
        c.title,
        c.category,
        c.status,
        c.channel,
        c.dateFiled,
        c.updatedAt,
        c.barangayId,
        c.isAnonymous ? "Anonymous Resident" : c.complainantName,
        c.isAnonymous ? "Not provided" : c.complainantContact,
        c.isAnonymous ? "Not provided" : c.complainantAddress,
        c.incidentDate,
        c.incidentLocation,
        c.personsInvolved ?? "",
        c.hearingAt ?? "",
        c.priority,
        c.resolution ?? "",
      ])
    ),
  ];

  return csvResponse(`baraaction-complaints-${manilaToday()}.csv`, rows);
}
