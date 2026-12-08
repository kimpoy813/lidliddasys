import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { VerifyForm } from "@/components/complaint/verify-form";

export const metadata: Metadata = { title: "Open a complaint | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * The resident gate between the complaint list and one complaint.
 *
 * Residents must verify too. The ownership check still runs — verifying
 * somebody else's number fails — but owning a complaint no longer means it can
 * be opened without its number, so a shared or left-open phone does not expose
 * everything the account holds.
 */
export default async function ResidentVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "resident") redirect("/admin");

  const { next } = await searchParams;
  const safeNext =
    next && next.startsWith("/resident/") && !next.startsWith("//")
      ? next
      : "/resident";

  return (
    <div className="py-4">
      <VerifyForm
        next={safeNext}
        purpose="view"
        title="Open a complaint"
        description="Enter the tracking number for the complaint you want to open. Current numbers look like BA-XXXX-XXXX; supported older formats are accepted as printed."
      />
    </div>
  );
}
