import type { MetadataRoute } from "next";

/** Lets a phone install ybrand to its home screen and open it without browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ybrand",
    short_name: "ybrand",
    description: "Be more than a customer. Own a piece of the brands you love, from $1.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f2f7",
    theme_color: "#f2f2f7",
    categories: ["finance", "shopping"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Scan", url: "/scan" },
      { name: "My shelf", url: "/shelf" },
    ],
  };
}
