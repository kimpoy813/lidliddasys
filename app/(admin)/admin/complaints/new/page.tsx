import type { Metadata } from "next";
import { ComplaintForm } from "@/components/complaint/complaint-form";

export const metadata: Metadata = {
  title: "Record Walk-in Complaint — BaraAction",
};

export default function RecordWalkInPage() {
  return (
    <ComplaintForm
      mode="walk-in"
      backHref="/admin/complaints"
      backLabel="Back to complaint records"
    />
  );
}