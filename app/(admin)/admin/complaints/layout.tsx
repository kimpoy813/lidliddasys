import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Complaint Management",
  description:
    "Review, assign, filter, and monitor complaint records across participating barangays.",
};

export default function ComplaintManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
