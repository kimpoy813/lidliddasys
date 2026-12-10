import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = { title: "Open a complaint | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * Compatibility route for old resident links. Account ownership, checked by
 * the destination page, is sufficient to open a linked complaint; no tracking
 * number is required again.
 */
export default async function ResidentVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  let destination = "/resident";

  if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    try {
      const parsed = new URL(next, "https://baraaction.invalid");
      if (
        parsed.origin === "https://baraaction.invalid" &&
        (parsed.pathname.startsWith("/resident/complaints/") ||
          parsed.pathname === "/print/complaint")
      ) {
        destination = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      // Invalid legacy links return to the resident dashboard.
    }
  }

  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(destination)}`);
  if (session.role !== "resident") redirect("/admin");
  redirect(destination);
}
