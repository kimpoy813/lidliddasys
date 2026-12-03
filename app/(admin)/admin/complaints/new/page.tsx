import type { Metadata } from "next";
import { ComplaintForm } from "@/components/complaint/complaint-form";
import { getBarangays } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Record Walk-in Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function RecordWalkInPage() {
  const barangays = await getBarangays();

  return (
    <ComplaintForm
      barangays={barangays}
      mode="walk-in"
      backHref="/admin/complaints"
      backLabel="Back to complaint records"
    />
  );
}
