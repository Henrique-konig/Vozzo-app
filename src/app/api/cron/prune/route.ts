import { db } from "@/server/db";
import { isCronAuthorized } from "@/server/cron-auth";

/** Daily cleanup for the Neon free tier: answers > 30 days, stale rate-limit rows. */
export async function POST(req: Request) {
  if (!isCronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  const cutoff = new Date(Date.now() - 30 * 86_400_000);
  const answers = await db.exerciseAnswer.deleteMany({ where: { createdAt: { lt: cutoff } } });
  const limits = await db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86_400_000) } } });
  return Response.json({ answers: answers.count, rateLimits: limits.count });
}
