import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track a Complaint | BaraAction",
  description:
    "Check the limited public status summary of a complaint filed with the Municipality of Lidlidda when public tracking is enabled for its record.",
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
