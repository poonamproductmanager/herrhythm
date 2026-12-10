import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HerRhythm",
    short_name: "HerRhythm",
    description: "Understand the weather within.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF5EF",
    theme_color: "#FBF5EF",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
