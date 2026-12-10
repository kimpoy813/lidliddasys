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
 * Optional tracking-number verification retained for legacy clients.
 *
 * A successful response records a short-lived verification grant, but no
 * complaint detail or action route requires it: account ownership and staff
 * role/barangay scope remain the authorization boundaries. POST keeps the
 * submitted number out of URLs, browser history, and referrer headers.
 *
 * Failures stay intentionally uninformative so this optional endpoint cannot
 * be used to enumerate complaints or barangay scope.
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
