import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
