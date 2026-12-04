import type { Metadata } from "next";
import { TrackClientView } from "@/components/public/track-client";

export const metadata: Metadata = {
  title: "Track a Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Tracking page.
 *
 * No records are loaded here at all. Complaints are looked up by number through
 * /api/track, which keeps the register on the server instead of shipping every
 * complaint to the browser.
 */
export default function TrackPage() {
  return <TrackClientView />;
}
