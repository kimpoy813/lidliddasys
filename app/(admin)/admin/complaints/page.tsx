import type { Metadata } from "next";
import { ComplaintsClientView } from "@/components/admin/complaints-client";
import { getBarangays, getComplaints } from "@/lib/repository";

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
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);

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

  return (
    <ComplaintsClientView
      complaints={complaints}
      barangays={barangays}
      initialQuery={q ?? ""}
      initialBarangay={initialBarangay}
    />
  );
}
