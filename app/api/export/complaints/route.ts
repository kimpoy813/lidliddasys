import { getComplaints } from "@/lib/repository";
import { csvResponse, csvRow } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const barangayId = url.searchParams.get("barangayId");
  const status = url.searchParams.get("status");
  const ids = url.searchParams.get("ids");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  let complaints = await getComplaints();
  if (barangayId) complaints = complaints.filter((c) => c.barangayId === barangayId);
  if (status) complaints = complaints.filter((c) => c.status === status);
  if (from) complaints = complaints.filter((c) => c.dateFiled >= from);
  if (to) complaints = complaints.filter((c) => c.dateFiled <= to);
  if (ids) {
    const wanted = new Set(ids.split(",").map((v) => v.trim()).filter(Boolean));
    complaints = complaints.filter((c) => wanted.has(c.id));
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
      "Priority",
      "Assigned to",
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
        c.priority,
        c.assignedTo ?? "Unassigned",
        c.resolution ?? "",
      ])
    ),
  ];

  return csvResponse(`baraaction-complaints-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
