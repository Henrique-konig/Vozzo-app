import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { daysBetween, localHour } from "../domain/dates";
import { recordActivity } from "../domain/streak";
import { checkAchievements } from "./achievements";

type Tx = Prisma.TransactionClient;

export type ActivityResult = {
  streak: { current: number; longest: number; freezes: number; firstToday: boolean; freezeEarned: boolean; milestone: number | null; reset: boolean };
  dailyXp: number;
  newAchievements: { id: string; title: string; description: string; icon: string; tier: string }[];
};

/**
 * The ONLY place XP, DailyActivity and Streak change. Call inside a transaction.
 * `countsForStreak` = a lesson was completed (or journal entry written).
 */
export async function applyActivity(
  tx: Tx,
  args: { userId: string; courseId: string; xp: number; reviewXp?: number; minutes: number; countsForStreak: boolean; at: Date; timezone: string; today: string },
): Promise<ActivityResult> {
  const { userId, courseId, xp, today } = args;
  await tx.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    create: { userId, courseId, totalXp: xp },
    update: { totalXp: { increment: xp } },
  });
  const day = await tx.dailyActivity.upsert({
    where: { userId_localDate: { userId, localDate: today } },
    create: { userId, localDate: today, xp, lessons: args.countsForStreak ? 1 : 0, minutes: args.minutes, reviewXp: args.reviewXp ?? 0 },
    update: {
      xp: { increment: xp },
      lessons: { increment: args.countsForStreak ? 1 : 0 },
      minutes: { increment: args.minutes },
      reviewXp: { increment: args.reviewXp ?? 0 },
    },
  });

  const prev = (await tx.streak.findUnique({ where: { userId } })) ?? { current: 0, longest: 0, lastActiveDate: null, freezes: 0 };
  const daysAway = prev.lastActiveDate ? Math.max(0, daysBetween(prev.lastActiveDate, today)) : 0;
  let streak: ActivityResult["streak"] = { ...prev, firstToday: false, freezeEarned: false, milestone: null, reset: false };
  if (args.countsForStreak) {
    const u = recordActivity(prev, today);
    await tx.streak.upsert({ where: { userId }, create: { userId, ...u.state }, update: u.state });
    for (const d of u.frozenDates) {
      await tx.dailyActivity.upsert({
        where: { userId_localDate: { userId, localDate: d } },
        create: { userId, localDate: d, freezeUsed: true },
        update: { freezeUsed: true },
      });
    }
    streak = { ...u.state, firstToday: u.firstToday, freezeEarned: u.freezeEarned, milestone: u.milestone, reset: u.reset };
  }

  const newAchievements = await checkAchievements(tx, userId, {
    localHour: localHour(args.at, args.timezone),
    daysAway: streak.firstToday ? daysAway : 0,
  });
  return {
    streak,
    dailyXp: day.xp,
    newAchievements: newAchievements.map(({ id, title, description, icon, tier }) => ({ id, title, description, icon, tier })),
  };
}
