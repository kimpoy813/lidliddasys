import { NextResponse } from "next/server";
import { getComplaints } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { currentSessionHash } from "@/lib/session-server";
import { csvResponse, csvRow } from "@/lib/csv";

export const dynamic = "force-dynamic";

/**
 * Complaint register export. Staff only — a CSV of every complaint contains the
 * same personal data as the records themselves, so it must not be downloadable
 * without a session.
 */
export async function GET(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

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
    // Exporting named records is exporting individual complaints, so each one
    // needs a live grant (spec §5). A bulk export of the register is aggregate
    // and does not, because it is the office's own working list rather than a
    // disclosure of one case file.
    const { hasGrant } = await import("@/lib/complaint-access");
    const sessionHash = await currentSessionHash();
    const permitted: typeof complaints = [];
    for (const complaint of complaints) {
      if (sessionHash && (await hasGrant(sessionHash, complaint.id))) permitted.push(complaint);
    }
    if (permitted.length !== complaints.length) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Verify each complaint's tracking number before exporting it. Bulk register export is available from Reports.",
        },
        { status: 403 }
      );
    }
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

  return csvResponse(`baraaction-complaints-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
