import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    resolveAlias: {
      module: { browser: "./src/features/pdf/compress/qpdf-node-shim.ts" },
      "node:fs/promises": { browser: "./src/features/pdf/compress/qpdf-node-shim.ts" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
