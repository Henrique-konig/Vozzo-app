import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Free tier: no Vercel image optimization quota usage.
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
