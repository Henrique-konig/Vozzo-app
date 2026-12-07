import { execSync } from "node:child_process";

// Preview deployments share the production database (Neon has one branch):
// only production applies migrations.
// Prisma's advisory lock is disabled: a session lock taken through Neon's
// pooler can outlive the build and block every later deploy (P1002), and
// with previews skipped only one build at a time migrates.
if (process.env.VERCEL_ENV === "preview") console.log("preview: skipping prisma migrate deploy");
else execSync("prisma migrate deploy", { stdio: "inherit", env: { ...process.env, PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1" } });
