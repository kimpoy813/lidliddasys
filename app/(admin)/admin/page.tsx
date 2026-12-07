import { redirect } from "next/navigation";
import { getSession, workspaceFor } from "@/lib/session-server";

/**
 * The admin area has no index of its own: which overview you see is decided by
 * your role. A municipal account belongs on the municipal dashboard, a barangay
 * account on its own barangay's — sending both to the municipal one showed
 * barangay staff a municipality-wide picture they could not act on.
 */
export default async function AdminIndexPage() {
  const session = await getSession();
  redirect(workspaceFor(session?.role ?? "barangay_admin", session?.barangayId));
}
