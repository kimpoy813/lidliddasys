import type { Metadata } from "next";
import { accountForInvite } from "@/lib/accounts";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";

export const metadata: Metadata = {
  title: "Set your password | BaraAction",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  super_admin: "DILG Municipal Office",
  barangay_admin: "Barangay Administrator",
  resident: "Resident",
};

/**
 * Invitation redemption.
 *
 * The token is checked on the server before anything renders. An expired or
 * already-used link says so plainly and offers no form, so a stale link from a
 * forwarded email cannot create a second password.
 */
export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const account = await accountForInvite(token);

  return (
    <AcceptInviteForm
      token={token}
      account={
        account
          ? {
              name: account.name,
              email: account.email,
              roleLabel: ROLE_LABEL[account.role] ?? "Account",
            }
          : null
      }
    />
  );
}
