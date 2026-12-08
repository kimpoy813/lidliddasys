import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { VerifyForm } from "@/components/complaint/verify-form";

export const metadata: Metadata = { title: "Complaint access verification | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * The staff gate between the register and a single complaint.
 *
 * This page exists because the spec forbids opening a complaint without its
 * tracking number, for every role including the municipal office. A directory
 * row links here rather than to the record; only a successful verification
 * issues the grant that the record itself requires.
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
    <div className="mx-auto max-w-[720px] py-6">
      <div className="mb-6">
        <p className="text-[12.5px] font-semibold text-accent-700">
          Access control
        </p>
        <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.01em] text-text-primary">
          Complaint access verification
        </h2>
        <p className="mt-2 max-w-[62ch] text-[14px] leading-relaxed text-text-secondary">
          Complaint details, complainant information, persons involved, evidence,
          and status controls are released only after the tracking number is
          verified. This applies to municipal and barangay staff as well as
          residents.
        </p>
      </div>

      <VerifyForm
        next={safeNext}
        purpose="manage"
        title="Verify a tracking number"
        description="Read the tracking number from the complaint acknowledgment, or from the register row you are opening."
      />

      <div className="mx-auto mt-6 max-w-[420px] border border-border bg-surface px-5 py-4">
        <h3 className="text-[13px] font-semibold text-text-primary">
          Why this is required
        </h3>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-text-secondary">
          <li>• It prevents a signed-in account from opening records in bulk.</li>
          <li>• It keeps a barangay workspace isolated even from its own staff.</li>
          <li>
            • Successful access verification is recorded in the audit log;
            verification attempts are stored separately.
          </li>
        </ul>
      </div>
    </div>
  );
}
