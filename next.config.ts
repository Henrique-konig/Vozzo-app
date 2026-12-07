import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // Free tier: no Vercel image optimization quota usage.
  images: { unoptimized: true },
  // Flaky mobile networks: retry Server Actions that never reached the server once back online (no double submit).
  experimental: { useOffline: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default withSerwist(nextConfig);
