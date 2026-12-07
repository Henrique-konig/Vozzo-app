import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "./env";

export function isCronAuthorized(req: Request): boolean {
  const secret = env.CRON_SECRET;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || got.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}
