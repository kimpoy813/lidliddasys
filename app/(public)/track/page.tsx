import type { Metadata } from "next";
import { TrackClientView } from "@/components/public/track-client";
import { getBarangays, getComplaints } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Track a Complaint | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Loads live records so a complaint filed a minute ago can be looked up here.
 * Previously this page searched the bundled reference array, so anything
 * submitted through the form was invisible.
 */
export default async function TrackPage() {
  const [complaints, barangays] = await Promise.all([
    getComplaints(),
    getBarangays(),
  ]);

  return <TrackClientView complaints={complaints} barangays={barangays} />;
}
