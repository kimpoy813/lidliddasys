import type { Metadata } from "next";
import { SetupForm } from "@/components/auth/setup-form";

export const metadata: Metadata = {
  title: "Set up BaraAction",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * First-run setup.
 *
 * This page is how a real deployment begins: the person installing the system
 * sets the first administrator's own password. Nothing is written until the
 * setup token is verified on the server, and the form cannot be used once an
 * administrator exists.
 */
export default function SetupPage() {
  return <SetupForm />;
}
