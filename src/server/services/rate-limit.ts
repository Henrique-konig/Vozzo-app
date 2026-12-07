import "server-only";
import { db } from "../db";

/** Fixed-window limiter in Postgres. Returns false when over the limit. */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / (windowSec * 1000)) * windowSec * 1000);
  const row = await db.rateLimit.upsert({
    where: { key },
    create: { key, windowStart, count: 1 },
    update: { count: { increment: 1 } },
  });
  if (row.windowStart.getTime() !== windowStart.getTime()) {
    await db.rateLimit.update({ where: { key }, data: { windowStart, count: 1 } });
    return true;
  }
  return row.count <= max;
}

export class RateLimitError extends Error {
  constructor() {
    super("Muitas tentativas. Espere um pouco e tente de novo.");
  }
}

export async function enforce(key: string, max: number, windowSec: number) {
  if (!(await rateLimit(key, max, windowSec))) throw new RateLimitError();
}
