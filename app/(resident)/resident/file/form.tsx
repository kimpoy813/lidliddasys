"use client";

import { ComplaintForm } from "@/components/complaint/complaint-form";
import type { Barangay } from "@/lib/types";

export function FileComplaintForm({
  barangays,
  categories,
  resident,
}: {
  barangays: Barangay[];
  categories?: string[];
  /** The signed-in resident's profile, used to pre-fill the complaint. */
  resident?: {
    name: string;
    contact: string;
    address: string;
    barangayId: string;
  };
}) {
  return (
    <ComplaintForm
      barangays={barangays}
      categories={categories}
      resident={resident}
      mode="resident"
      backHref="/resident"
      backLabel="Back to My Complaints"
    />
  );
}
