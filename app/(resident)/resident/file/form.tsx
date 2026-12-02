"use client";

import { ComplaintForm } from "@/components/complaint/complaint-form";

export function FileComplaintForm() {
  return (
    <ComplaintForm
      mode="resident"
      backHref="/resident"
      backLabel="Back to My Complaints"
    />
  );
}