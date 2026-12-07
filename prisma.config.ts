import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations use the DIRECT (unpooled) Neon URL; the app uses the pooled one.
// DATABASE_URL_UNPOOLED is what the Vercel x Neon integration provides.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL },
});
