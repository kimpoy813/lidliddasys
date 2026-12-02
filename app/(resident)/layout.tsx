import { SessionProvider } from "@/lib/session";
import { ResidentShell } from "@/components/resident/resident-shell";

export default function ResidentLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ResidentShell>{children}</ResidentShell>
    </SessionProvider>
  );
}