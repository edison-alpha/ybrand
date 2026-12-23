import type { MetadataRoute } from "next";
import { CATALOG } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

/** Empty until the public address is set, because a sitemap needs full addresses. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) return [];
  return ["/welcome", "/about", ...CATALOG.map((c) => `/brand/${c.id}`)].map((path) => ({
    url: SITE_URL + path,
  }));
}
