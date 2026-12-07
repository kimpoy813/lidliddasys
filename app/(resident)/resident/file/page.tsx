import type { Metadata } from "next";
import { FileComplaintForm } from "./form";
import { getBarangays } from "@/lib/repository";
import { getCategoryNames } from "@/lib/config";

export const metadata: Metadata = {
  title: "File a Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ResidentFilePage() {
  // The category list is configuration (spec §9), so the form offers what the
  // municipal office has active today rather than a list compiled into a bundle.
  const [barangays, categories] = await Promise.all([getBarangays(), getCategoryNames()]);

  return <FileComplaintForm barangays={barangays} categories={categories} />;
}
