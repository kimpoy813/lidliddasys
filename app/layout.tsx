import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import { InstallProvider } from "@/components/pwa/install-provider";

export const metadata: Metadata = {
  title: {
    default: "BaraAction | Community Complaint Handling System",
    template: "%s",
  },
  description:
    "BaraAction is the community complaint handling system of the Municipality of Lidlidda, Ilocos Sur. File, track, and monitor community complaints.",
  icons: {
    icon: [
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-64.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  applicationName: "BaraAction",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BaraAction", statusBarStyle: "default" },
  authors: [{ name: "Municipality of Lidlidda" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F1C31",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><InstallProvider>{children}</InstallProvider></body>
    </html>
  );
}