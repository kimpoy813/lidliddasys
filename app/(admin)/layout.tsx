import type { Metadata } from "next";
import { SessionProvider } from "@/lib/session";
import { AdminFrame } from "@/components/admin/admin-frame";

export const metadata: Metadata = {
  title: {
    default: "Administration | BaraAction",
    template: "%s | BaraAction",
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AdminFrame>{children}</AdminFrame>
    </SessionProvider>
  );
}