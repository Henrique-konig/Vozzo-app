/** Deletes ExerciseAnswer rows older than 30 days (Neon free storage). Run by the daily GitHub Action. */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }) });
const cutoff = new Date(Date.now() - 30 * 86_400_000);
const { count } = await db.exerciseAnswer.deleteMany({ where: { createdAt: { lt: cutoff } } });
await db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86_400_000) } } });
console.log(`pruned ${count} answers older than ${cutoff.toISOString()}`);
await db.$disconnect();
