import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FREUS AI",
    short_name: "FREUS AI",
    description: "AI rejissyor bilan professional motion videolar.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0c0c0c",
    theme_color: "#0c0c0c",
    lang: "uz",
    categories: ["productivity", "business", "photo"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Video yaratish", url: "/yaratish", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Tarix", url: "/tarix", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
