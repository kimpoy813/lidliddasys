import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { PageHeader } from "@/components/ui/card";
import { VerifyForm } from "@/components/complaint/verify-form";
import { LocalizedText } from "@/components/i18n/language-provider";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = { title: "Complaint access verification | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * The staff gate between the register and a single complaint. A directory row
 * links here rather than to the record; only successful verification issues
 * the grant that the record itself requires.
 */
export default async function StaffVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role === "resident") redirect("/resident");

  const { next } = await searchParams;

  // Only ever redirect to a complaint under this app, never to an absolute or
  // protocol-relative URL — an open redirect on an authentication page is a
  // phishing gift.
  const safeNext =
    next && next.startsWith("/admin/complaints/") && !next.startsWith("//")
      ? next
      : "/admin/complaints";

  return (
    <div className="mx-auto max-w-[720px] space-y-6 py-6">
      <PageHeader
        icon={<BrandGraphicIcon name="verification" size={28} />}
        eyebrow="Access control"
        title="Complaint access verification"
        description="Complaint details, complainant information, persons involved, evidence, and status controls are released only after the tracking number is verified. This applies to municipal and barangay staff as well as residents."
      />

      <VerifyForm
        next={safeNext}
        purpose="manage"
        title="Verify a tracking number"
        description="Read the tracking number from the complaint acknowledgment, or from the register row you are opening."
      />

      <aside className="mx-auto max-w-[420px] border-t border-border-tint pt-4" aria-labelledby="verification-reason-heading">
        <h2 id="verification-reason-heading" className="text-[14px] font-semibold text-text-primary">
          <LocalizedText>Why this is required</LocalizedText>
        </h2>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-text-secondary">
          <li><LocalizedText>• It prevents a signed-in account from opening records in bulk.</LocalizedText></li>
          <li><LocalizedText>• It keeps a barangay workspace isolated even from its own staff.</LocalizedText></li>
          <li><LocalizedText>• Successful access verification is recorded in the audit log; verification attempts are stored separately.</LocalizedText></li>
        </ul>
      </aside>
    </div>
  );
}
