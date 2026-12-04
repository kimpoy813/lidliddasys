import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/sign-out — revokes the session row and clears both cookies.
 *
 * POST rather than GET so a stray link or prefetch cannot sign someone out.
 */
export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true });
}
