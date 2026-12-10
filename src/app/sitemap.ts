import type { MetadataRoute } from "next";
import { DEMOS } from "@/data/demos";
import { SITE_URL } from "@/lib/site";

/** /sitemap.xml: the pages search engines should know about. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/builder`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/demo`, changeFrequency: "monthly", priority: 0.8 },
    // The demos' data changes daily (it resets every night).
    ...DEMOS.map((d) => ({
      url: `${SITE_URL}${d.href}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/about`, changeFrequency: "yearly", priority: 0.5 },
  ];
}
