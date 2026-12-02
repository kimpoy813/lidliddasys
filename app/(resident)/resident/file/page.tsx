import type { Metadata } from "next";
import { FileComplaintForm } from "./form";

export const metadata: Metadata = {
  title: "File a Complaint — BaraAction",
};

export default function ResidentFilePage() {
  return <FileComplaintForm />;
}