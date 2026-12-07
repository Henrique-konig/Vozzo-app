import { execSync } from "node:child_process";

// Preview deployments share the production database (Neon has one branch):
// only production applies migrations, so two builds never fight over the lock.
if (process.env.VERCEL_ENV === "preview") console.log("preview: skipping prisma migrate deploy");
else execSync("prisma migrate deploy", { stdio: "inherit" });
