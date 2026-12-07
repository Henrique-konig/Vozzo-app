import "server-only";
import { db } from "../db";
import { DEFAULT_COURSE } from "../content";
import { localDate } from "../domain/dates";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireUserId } from "../auth";
import { streakStatus } from "../domain/streak";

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


/** Everything the app shell needs, loaded once per request. */
export const getViewer = cache(async () => {
  const userId = await requireUserId();
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { streak: true, enrollments: true },
  });
  if (!user) redirect("/login");
  const today = localDate(new Date(), user.timezone);
  const day = await db.dailyActivity.findUnique({ where: { userId_localDate: { userId, localDate: today } } });
  const enrollment = user.enrollments.find((e) => e.courseId === DEFAULT_COURSE) ?? null;
  return {
    user,
    today,
    enrollment,
    streak: { ...streakStatus(user.streak ?? { current: 0, longest: 0, lastActiveDate: null, freezes: 0 }, today), freezes: user.streak?.freezes ?? 0, longest: user.streak?.longest ?? 0 },
    todayXp: day?.xp ?? 0,
    totalXp: enrollment?.totalXp ?? 0,
  };
});
export type Viewer = Awaited<ReturnType<typeof getViewer>>;
