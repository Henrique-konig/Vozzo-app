import "server-only";
import { db } from "../db";
import { DEFAULT_COURSE } from "../content";
import { localDate } from "../domain/dates";

export async function getUser(userId: string) {
  return db.user.findUniqueOrThrow({ where: { id: userId } });
}

/** Ensures the default enrollment + streak rows exist. Idempotent. */
export async function ensureEnrollment(userId: string, courseId = DEFAULT_COURSE) {
  return db.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    create: { userId, courseId },
    update: {},
  });
}

export async function todayFor(userId: string, at = new Date()) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  return { today: localDate(at, u.timezone), timezone: u.timezone };
}
