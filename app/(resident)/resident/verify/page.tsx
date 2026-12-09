import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { PageHeader } from "@/components/ui/card";
import { VerifyForm } from "@/components/complaint/verify-form";
import { LocalizedText } from "@/components/i18n/language-provider";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = { title: "Open a complaint | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * The resident gate between the complaint list and one complaint.
 * Residents must verify too. The ownership check still runs — verifying
 * somebody else's number fails — but owning a complaint no longer means it can
 * be opened without its number.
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
    <div className="mx-auto max-w-[720px] space-y-6 py-4">
      <PageHeader
        icon={<BrandGraphicIcon name="verification" size={28} />}
        eyebrow="Access control"
        title="Verify and open a complaint"
        description="Full complaint details are released only after the tracking number is verified. The same check applies to all resident accounts."
      />

      <VerifyForm
        next={safeNext}
        purpose="view"
        title="Enter the tracking number"
        description="Enter the tracking number for the complaint you want to open. Current numbers look like BA-XXXX-XXXX; supported older formats are accepted as printed."
      />

      <aside className="mx-auto max-w-[420px] border-t border-border-tint pt-4" aria-labelledby="verification-help-heading">
        <h2 id="verification-help-heading" className="text-[14px] font-semibold text-text-primary">
          <LocalizedText>Need help finding the number?</LocalizedText>
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>Check the confirmation screen or printed acknowledgment. For help, contact the Municipal Office.</LocalizedText>
        </p>
        <a
          href="tel:+63776330100"
          className="mt-2 inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
        >
          <LocalizedText>Call the Municipal Office</LocalizedText>
        </a>
      </aside>
    </div>
  );
}
