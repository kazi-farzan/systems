import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Crawlers that collect pages for AI training or AI answers. They're refused the whole
 * site: they bring no visitors, and they crawl hard (one of them walking the demos'
 * endless sort/page/week links cost a day's worth of the free hosting plan).
 * Google-Extended and Applebot-Extended only opt out of AI training; normal Google
 * and Apple search are unaffected.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "CCBot",
  "Google-Extended",
  "Applebot-Extended",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "FacebookBot",
  "PerplexityBot",
  "cohere-ai",
  "Diffbot",
  "ImagesiftBot",
  "Omgilibot",
  "Timpibot",
  "YouBot",
];

/**
 * /robots.txt: search engines may read every page, but not the API endpoints, and not
 * URLs with a query string. The demos' ?sort=, ?page=, ?week= and ?order= links make
 * endless URL combinations, each one a fresh server render; the plain demo URLs say it all.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_CRAWLERS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/api/", "/styleguide", "/*?"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
