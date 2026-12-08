import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  outputFileTracingIncludes: {
    "/*": [
      "./prisma/dev.db",
      "./src/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node",
      "./src/generated/prisma/libquery_engine-*.so.node",
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
