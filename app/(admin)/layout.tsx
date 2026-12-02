import { SessionProvider } from "@/lib/session";
import { AdminFrame } from "@/components/admin/admin-frame";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AdminFrame>{children}</AdminFrame>
    </SessionProvider>
  );
}