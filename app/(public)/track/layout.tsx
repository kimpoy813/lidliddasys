import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track a Complaint | BaraAction",
  description:
    "Check the status and latest update of a complaint filed with the Municipality of Lidlidda using its tracking number.",
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
