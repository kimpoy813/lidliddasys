import type { Metadata } from "next";
import { ComplaintsClientView } from "@/components/admin/complaints-client";
import {
  complaintsReadFaulty,
  getBarangays,
  getComplaints,
} from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeComplaintsAndBarangays, scopeFor } from "@/lib/scope";

export const metadata: Metadata = {
  title: "Complaint Management | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Server wrapper. Loads live records so a newly filed complaint appears here
 * immediately, then hands them to the interactive table.
 */
export default async function ComplaintManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; barangay?: string }>;
}) {
  // One session, one scope, applied to every list on the page. A barangay
  // administrator opens this register to work their own records; the unscoped
  // list showed them other barangays' complaints, which they can neither open
  // nor act on.
  const session = await getSession();
  const scope = scopeFor(session);
  const [allComplaints, allBarangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);
  const { complaints, barangays } = scopeComplaintsAndBarangays(
    scope,
    allComplaints,
    allBarangays,
  );

  // The workspace header search lands here as ?q=…, so the table opens
  // pre-filtered rather than making the user type the same thing twice.
  //
  // The barangay table links here as ?barangay=<id>. That link used to arrive
  // and be ignored, so "View records" opened the unfiltered register — the
  // table now honours the parameter, and the FilterBar shows it as a removable
  // chip so the arrived-at state is visible.
  const { q, barangay } = await searchParams;
  const initialBarangay =
    barangay && barangays.some((b) => b.id === barangay) ? barangay : "All";

  // An empty list is only good news if the read worked. Otherwise the register
  // said "No complaint records found" over records that were simply not read.
  if (complaints.length === 0 && complaintsReadFaulty()) {
    throw new Error(
      "The complaint records could not be read. Check /api/health and the database connection."
    );
  }

  return (
    <ComplaintsClientView
      complaints={complaints}
      barangays={barangays}
      initialQuery={q ?? ""}
      initialBarangay={initialBarangay}
    />
  );
}
