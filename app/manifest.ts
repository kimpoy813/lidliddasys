import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BaraAction — Lidlidda",
    short_name: "BaraAction",
    description: "File and follow community complaints in Lidlidda.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F7FC",
    theme_color: "#0C111D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
