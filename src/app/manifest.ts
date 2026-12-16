import type { MetadataRoute } from "next";
import { GAME_DESCRIPTION, GAME_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: GAME_NAME,
    short_name: "Healthy Plate",
    description: GAME_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#effaf8",
    theme_color: "#0c8075",
    categories: ["games", "health", "education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
