import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = { title: "Open a complaint | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * Compatibility route for old staff links. Staff access is determined by the
 * signed-in role and barangay scope, not by a second tracking-number check.
 */
export default async function StaffVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  let destination = "/admin/complaints";

  if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    try {
      const parsed = new URL(next, "https://baraaction.invalid");
      const detailPath = /^\/admin\/complaints\/[^/]+$/.test(parsed.pathname) &&
        parsed.pathname !== "/admin/complaints/verify" &&
        parsed.pathname !== "/admin/complaints/new";
      if (
        parsed.origin === "https://baraaction.invalid" &&
        (detailPath || parsed.pathname === "/print/complaint")
      ) {
        destination = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      // Invalid legacy links return to the complaint register.
    }
  }

  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(destination)}`);
  if (session.role === "resident") redirect("/resident");
  redirect(destination);
}
