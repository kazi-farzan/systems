/**
 * A cheap gate in front of the live demos and their API, which are the only pages that
 * run server code and query the database on every request. It runs before any render:
 *
 *   1. AI crawlers are refused outright (robots.txt asks them to stay away; this enforces it).
 *   2. Other bots may read the plain demo pages, but not ?sort=/?page=/?week=/?order= variants:
 *      those links combine into endless URLs, and a crawler following them is what
 *      blew through the hosting plan's limits.
 *   3. Every visitor gets a per-IP request limit.
 *
 * The limit is kept in memory, so it's per server instance and best effort: enough to
 * stop one runaway client cheaply. Vercel Firewall rules are the stronger, free backstop.
 */
import { NextResponse, type NextRequest } from "next/server";

const AI_CRAWLER =
  /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-Web|anthropic-ai|CCBot|Bytespider|Amazonbot|meta-externalagent|FacebookBot|PerplexityBot|cohere-ai|Diffbot|ImagesiftBot|Omgilibot|Timpibot|YouBot/i;

// "Googlebot/2.1", "PetalBot;", "Slackbot-...", or a "+https://..." info link (browsers
// never send one). Not a bare "bot": some phone models are called that ("CUBOT X19").
const ANY_BOT =
  /[a-z]bot[/;)-]|\+https?:\/\/|crawl|spider|slurp|scrape|curl\/|wget\/|python-|httpx|aiohttp|go-http-client|java\/|okhttp|axios|node-fetch|undici|headless/i;

/** Requests per IP per minute: demo page loads and navigations, and the demo API. */
const LIMITS = { page: 60, api: 10 };
const WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 5_000;

const hits = new Map<string, { count: number; windowStart: number }>();

/** Counts one request; false once this IP is over its limit for the current minute. */
function allow(key: string, limit: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    // Keep memory bounded: drop expired entries before tracking a new IP.
    if (hits.size >= MAX_TRACKED_IPS) {
      for (const [k, v] of hits) if (now - v.windowStart >= WINDOW_MS) hits.delete(k);
      if (hits.size >= MAX_TRACKED_IPS) hits.clear();
    }
    hits.set(key, { count: 1, windowStart: now });
    return true;
  }
  entry.count++;
  return entry.count <= limit;
}

function refuse(status: 403 | 429, message: string) {
  return new NextResponse(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });
}

export function proxy(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  const { pathname, searchParams } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (AI_CRAWLER.test(ua)) return refuse(403, "AI crawlers are not allowed on this site.");

  const isBot = ua === "" || ANY_BOT.test(ua);
  // Next adds ?_rsc= to its own client requests; only the page's real parameters count.
  const hasParams = [...searchParams.keys()].some((k) => k !== "_rsc");
  if (isBot && (isApi || hasParams)) {
    return refuse(403, "Automated clients may only read the plain demo pages.");
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const kind = isApi ? "api" : "page";
  if (!allow(`${kind}:${ip}`, LIMITS[kind])) {
    return refuse(429, "Too many requests. Please wait a minute and try again.");
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Demo pages, but not link prefetches: those fetch the static page shell, which the
    // CDN serves without running any code, and the proxy would only add cost to them.
    { source: "/demo/:path+", missing: [{ type: "header", key: "next-router-prefetch" }] },
    // The public demo API. Not /api/cron: Vercel's own scheduler calls that.
    "/api/demo/:path*",
  ],
};
