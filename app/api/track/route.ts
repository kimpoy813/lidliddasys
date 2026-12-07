import { NextResponse } from "next/server";
import { getBarangays, getComplaints } from "@/lib/repository";
import type { ComplaintStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Fields a complainant needs to see. Contact details and addresses never leave
 *  the server, so a tracking number cannot be turned into a directory search. */
export interface TrackedComplaint {
  trackingNumber: string;
  title: string;
  category: string;
  status: ComplaintStatus;
  channel: string;
  dateFiled: string;
  updatedAt: string;
  barangayName: string;
  latestUpdate?: { title: string; description: string; date: string };
  /**
   * The hearing notice. Safe to publish: it is the appointment the complainant
   * was summoned to, and the record's own party is the one holding the tracking
   * number. No name, contact, or address travels with it.
   */
  hearing?: { at: string; where: string };
}

const squash = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * GET /api/track?number=BA-2026-0001 — public status lookup for one complaint.
 *
 * The page used to send every complaint to the browser so it could filter
 * locally, which handed any visitor the whole register. Here the filtering
 * happens on the server and only the matched record comes back, stripped of
 * personal data.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = (url.searchParams.get("number") ?? "").trim();
  if (!raw) {
    return NextResponse.json({ found: false, error: "Enter a tracking number." }, { status: 400 });
  }

  const normalised = squash(raw);
  if (normalised.length < 4) {
    return NextResponse.json({ found: false, error: "Enter a tracking number." }, { status: 400 });
  }

  const [complaints, barangays] = await Promise.all([getComplaints(), getBarangays()]);
  const match =
    complaints.find((c) => squash(c.trackingNumber) === normalised) ??
    complaints.find((c) => c.id.toLowerCase() === raw.toLowerCase());

  if (!match) {
    return NextResponse.json({ found: false });
  }

  const latest = match.timeline[match.timeline.length - 1];
  const payload: TrackedComplaint = {
    trackingNumber: match.trackingNumber,
    title: match.title,
    category: match.category,
    status: match.status,
    channel: match.channel,
    dateFiled: match.dateFiled,
    updatedAt: match.updatedAt,
    barangayName:
      barangays.find((b) => b.id === match.barangayId)?.name ?? "Unassigned",
    latestUpdate: latest
      ? { title: latest.title, description: latest.description, date: latest.date }
      : undefined,
    hearing:
      match.status === "Hearing Scheduled" && match.hearingAt
        ? { at: match.hearingAt, where: match.hearingWhere ?? "Barangay Hall" }
        : undefined,
  };

  return NextResponse.json({ found: true, complaint: payload });
}
