import type { Metadata } from "next";
import { FileComplaintForm } from "./form";
import { getBarangays } from "@/lib/repository";

export const metadata: Metadata = {
  title: "File a Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ResidentFilePage() {
  const barangays = await getBarangays();

  return <FileComplaintForm barangays={barangays} />;
}
