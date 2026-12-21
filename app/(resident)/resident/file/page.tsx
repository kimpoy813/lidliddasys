import type { Metadata } from "next";
import { FileComplaintForm } from "./form";
import { getActiveBarangays, getUserById } from "@/lib/repository";
import { getCategoryNames } from "@/lib/config";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "File a Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ResidentFilePage() {
  // The category list is configuration (spec §9), so the form offers what the
  // municipal office has active today rather than a list compiled into a bundle.
  const [barangays, categories, session] = await Promise.all([
    getActiveBarangays(),
    getCategoryNames(),
    getSession(),
  ]);

  /**
   * The signed-in resident's own details, read here on the server so the form
   * can fill them in.
   *
   * These are the same three fields the complaint asks for (name, contact,
   * address) plus the home barangay, and they are read from the account rather
   * than from the client, so what is pre-filled is what the office has on file
   * — not whatever the browser last remembered.
   */
  const account =
    session?.role === "resident" ? await getUserById(session.userId) : null;

  return (
    <FileComplaintForm
      barangays={barangays}
      categories={categories}
      resident={
        account
          ? {
              name: account.name ?? "",
              contact: account.contact ?? "",
              address: account.address ?? "",
              barangayId: account.barangayId ?? "",
            }
          : undefined
      }
    />
  );
}
