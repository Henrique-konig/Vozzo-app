import { createSerwistRoute } from "@serwist/turbopack";

// Builds the service worker at build time and serves it at /serwist/sw.js (scope "/").
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  additionalPrecacheEntries: [{ url: "/offline", revision: "1" }],
});
