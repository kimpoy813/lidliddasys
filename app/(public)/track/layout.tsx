import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track a Complaint | BaraAction",
  description:
    "Check a limited status/date and barangay summary by tracking number without signing in. New complaints have public tracking enabled by default; older records retain their existing setting.",
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
