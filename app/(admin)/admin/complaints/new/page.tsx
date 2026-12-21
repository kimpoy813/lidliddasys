import type { Metadata } from "next";
import { ComplaintForm } from "@/components/complaint/complaint-form";
import { getCategoryNames } from "@/lib/config";
import { getActiveBarangays } from "@/lib/repository";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Record Walk-in Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Walk-in intake.
 *
 * A barangay administrator records walk-ins for their own barangay only — the
 * complaint is filed at their hall, and letting them choose another would both
 * misattribute the record and put it outside their own read scope, where it
 * would vanish from their register. The municipal office sees every barangay,
 * so the choice stays open for them.
 */
export default async function RecordWalkInPage({
  searchParams,
}: {
  searchParams: Promise<{ barangay?: string }>;
}) {
  const [barangays, session, params, categories] = await Promise.all([
    getActiveBarangays(),
    getSession(),
    searchParams,
    getCategoryNames(),
  ]);

  const lockedBarangay =
    session?.role === "barangay_admin" ? session.barangayId : undefined;

  // The municipality-wide case can arrive pre-filtered from a barangay row.
  const requested = params.barangay;
  const preselected =
    !lockedBarangay && requested && barangays.some((b) => b.id === requested)
      ? requested
      : undefined;

  return (
    <ComplaintForm
      barangays={barangays}
      categories={categories}
      mode="walk-in"
      backHref="/admin/complaints"
      backLabel="Back to complaint records"
      walkInBarangayId={lockedBarangay}
      defaultBarangayId={preselected}
    />
  );
}
