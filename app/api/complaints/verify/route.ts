import { NextResponse } from "next/server";
import { getSession, currentSessionHash } from "@/lib/session-server";
import {
  isLockedOut,
  lockoutRemainingSeconds,
  verifyAndGrant,
} from "@/lib/complaint-access";
import { isValidAnyTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

/**
 * Verifies a tracking number and issues a complaint access grant.
 *
 * POST rather than GET, so the number never lands in a URL, a browser history
 * entry, a referrer header, or a server access log.
 *
 * The response is intentionally uninformative on failure: one message for a
 * wrong number, a number belonging to another barangay, and a number that does
 * not exist. Anything more specific would let a caller enumerate which numbers
 * are real, and *that* would undo the point of an eight-character secret.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Sign in to open a complaint." },
      { status: 401, headers: NO_STORE }
    );
  }

  const sessionHash = await currentSessionHash();
  if (!sessionHash) {
    return NextResponse.json(
      { ok: false, error: "Your session has ended. Sign in again." },
      { status: 401, headers: NO_STORE }
    );
  }

  let body: { trackingNumber?: unknown; purpose?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Enter the tracking number." },
      { status: 400, headers: NO_STORE }
    );
  }

  const raw = typeof body.trackingNumber === "string" ? body.trackingNumber : "";
  if (!raw.trim()) {
    return NextResponse.json(
      { ok: false, error: "Enter the tracking number." },
      { status: 400, headers: NO_STORE }
    );
  }
  if (raw.length > 40) {
    return NextResponse.json(
      { ok: false, error: "Enter the tracking number." },
      { status: 400, headers: NO_STORE }
    );
  }

  // Cooldown is checked before the format test so a locked-out caller cannot
  // learn anything by probing with deliberately malformed input.
  if (await isLockedOut(session.userId)) {
    const seconds = await lockoutRemainingSeconds(session.userId);
    const minutes = Math.ceil(seconds / 60);
    return NextResponse.json(
      {
        ok: false,
        error: `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
        retryAfterSeconds: seconds,
      },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(seconds) } }
    );
  }

  const trackingNumber = normalizeTrackingNumber(raw);
  if (!isValidAnyTrackingNumber(trackingNumber)) {
    // A malformed number is still recorded as a failed attempt, so guessing at
    // the shape of the format costs the same budget as guessing values.
    await verifyAndGrant(session, sessionHash, trackingNumber);
    return NextResponse.json(
      { ok: false, error: "That tracking number could not be verified." },
      { status: 404, headers: NO_STORE }
    );
  }

  const purpose = body.purpose === "manage" ? "manage" : "view";
  if (purpose === "manage" && session.role === "resident") {
    return NextResponse.json(
      { ok: false, error: "Residents cannot manage complaint records." },
      { status: 403, headers: NO_STORE }
    );
  }

  const result = await verifyAndGrant(session, sessionHash, trackingNumber, purpose);
  if (!result.ok) {
    const locked = result.reason === "locked_out";
    return NextResponse.json(
      {
        ok: false,
        error: locked
          ? "Too many attempts. Try again later."
          : "That tracking number could not be verified.",
      },
      { status: locked ? 429 : 404, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    { ok: true, complaintId: result.complaintId },
    { headers: NO_STORE }
  );
}
