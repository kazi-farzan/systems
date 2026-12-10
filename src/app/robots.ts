import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** /robots.txt: crawlers may read every page, but not the API endpoints. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/styleguide"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
