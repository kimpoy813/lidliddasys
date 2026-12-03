"use client";

import { ComplaintForm } from "@/components/complaint/complaint-form";
import type { Barangay } from "@/lib/types";

export function FileComplaintForm({ barangays }: { barangays: Barangay[] }) {
  return (
    <ComplaintForm
      barangays={barangays}
      mode="resident"
      backHref="/resident"
      backLabel="Back to My Complaints"
    />
  );
}
