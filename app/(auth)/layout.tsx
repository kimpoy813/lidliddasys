import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Account Access | BaraAction",
    template: "%s | BaraAction",
  },
  description:
    "Sign in or create an account to file and track complaints with the Municipality of Lidlidda.",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
