import type { MetadataRoute } from "next";
import { CATALOG } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/welcome", "/about", "/terms", "/privacy", ...CATALOG.map((c) => `/brand/${c.id}`)].map(
    (path) => ({
      url: SITE_URL + path,
    }),
  );
}
