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
export default async function ComplaintManagementPage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);

  return <ComplaintsClientView complaints={complaints} barangays={barangays} />;
}
