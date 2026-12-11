import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy: the browser only runs scripts, styles, fonts and images from
// this site itself, never from anywhere else. 'unsafe-inline' is needed because Next
// writes small inline scripts into static pages; the stricter "nonce" version would make
// every page render per request and lose the cached static shells (nonces also don't work
// with Partial Prerendering, which cacheComponents turns on). The trade is small here: no
// third-party scripts and no user-supplied HTML, so there's nothing to inject. Dev also needs
// 'unsafe-eval' (React uses eval for its debugging overlay, never in production).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Older browsers' version of frame-ancestors: nobody may show this site in an iframe.
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let the browser guess a file's type (a "text file" can't be run as a script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only "systems.farzankazi.com" as the referrer, never full URLs.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs the camera, microphone or location: switch them off.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // The live demos' database reads. Fresh enough to feel live (at most a minute old,
    // and a visitor's own change clears it at once), but a page view within that minute
    // costs no database query. expire stays under 5 minutes on purpose: that keeps the
    // data out of the build's prerender, so a deploy never needs the database to be up.
    demo: { stale: 30, revalidate: 60, expire: 240 },
  },
  // The share image reads its fonts from disk when it runs. Make sure those files are
  // packed into the deployed function (paths built at runtime can be missed otherwise).
  outputFileTracingIncludes: {
    "/opengraph-image": ["./src/app/_fonts/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
