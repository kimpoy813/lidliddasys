import type { Metadata } from "next";
import { PublicPageHero } from "@/components/public/public-page-hero";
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
  return (
    <>
      <PublicPageHero
        titleId="track-heading"
        eyebrow="Monitoring"
        artwork="track"
        title="Track a complaint"
        description="Enter a current or supported older tracking number. A summary appears only when public tracking is enabled for that record; anyone with its number can see the summary, so keep it private."
      />
      <TrackClientView />
    </>
  );
}
