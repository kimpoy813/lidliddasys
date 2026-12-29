import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, workspaceFor } from "@/lib/session-server";
import { SetPasswordForm } from "@/components/auth/set-password-form";

export const metadata: Metadata = {
  title: "Choose a new password | BaraAction",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * The change-password gate for a temporary password.
 *
 * Deliberately a top-level route rather than a child of the `(auth)` group:
 * that group has a loading boundary, and a redirect thrown inside a streamed
 * segment answers 200 with a client-side redirect instead of a real 307. A
 * gate should refuse with a status, not with a script.
 *
 * The Municipal Office sets one when a person cannot sign in. From then on the
 * account is signed in but held closed: this page is the only thing that opens
 * it, because the temporary value was read out or printed and must not become
 * the password that keeps working.
 *
 * The check lives in three places on purpose — the sign-in route, this page,
 * and both workspace layouts — so a bookmark, a back button, or a stale tab
 * cannot walk past it.
 */
export default async function SetPasswordPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (!session.mustChangePassword) redirect(workspaceFor(session.role));

  return <SetPasswordForm email={session.email} workspace={workspaceFor(session.role)} />;
}
