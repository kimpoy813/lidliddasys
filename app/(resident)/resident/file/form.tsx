"use client";

import { ComplaintForm } from "@/components/complaint/complaint-form";
import type { Barangay } from "@/lib/types";

export function FileComplaintForm({
  barangays,
  categories,
}: {
  barangays: Barangay[];
  categories?: string[];
}) {
  return (
    <ComplaintForm
      barangays={barangays}
      categories={categories}
      mode="resident"
      backHref="/resident"
      backLabel="Back to My Complaints"
    />
  );
}
