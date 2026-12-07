import "server-only";
import { achievements } from "../../../content/achievements";
import type { Prisma } from "@/generated/prisma/client";
import { CEFR, type CefrLevel } from "../content/schema";
import { evaluate, type AchievementDef, type Stats } from "../domain/achievements/engine";
import { MASTERED_STABILITY } from "../domain/srs";

type Tx = Prisma.TransactionClient;
export { achievements };
export const achievementById = new Map(achievements.map((a) => [a.id, a]));

export async function collectStats(tx: Tx, userId: string, ctx: { localHour?: number; daysAway?: number } = {}): Promise<Stats> {
  const [streak, enrollments, lessons, perfect, cards, exams, followers, following, reviews, journal] = await Promise.all([
    tx.streak.findUnique({ where: { userId } }),
    tx.enrollment.findMany({ where: { userId }, select: { totalXp: true, estimatedLevel: true } }),
    tx.lessonAttempt.count({ where: { userId, kind: { in: ["lesson", "daily"] }, completedAt: { not: null } } }),
    tx.lessonAttempt.count({ where: { userId, perfect: true, completedAt: { not: null } } }),
    tx.reviewCard.count({ where: { userId, state: "REVIEW", stability: { gte: MASTERED_STABILITY } } }),
    tx.examAttempt.findMany({ where: { userId, kind: "weekly", finishedAt: { not: null } }, select: { score: true } }),
    tx.follow.count({ where: { followingId: userId } }),
    tx.follow.count({ where: { followerId: userId } }),
    tx.reviewCard.aggregate({ where: { userId }, _sum: { reps: true } }),
    tx.journalEntry.count({ where: { userId } }),
  ]);
  const highest = enrollments.reduce<CefrLevel>((m, e) => (CEFR.indexOf(e.estimatedLevel) > CEFR.indexOf(m) ? e.estimatedLevel : m), "A1");
  return {
    streak: streak?.current ?? 0,
    totalXp: enrollments.reduce((s, e) => s + e.totalXp, 0),
    lessonsCompleted: lessons,
    perfectLessons: perfect,
    highestLevel: highest,
    wordsMastered: cards,
    bestExamScore: Math.max(0, ...exams.map((e) => e.score ?? 0)),
    examsTaken: exams.length,
    localHour: ctx.localHour ?? null,
    followers,
    following,
    daysAway: ctx.daysAway ?? 0,
    courses: enrollments.length,
    reviewsDone: reviews._sum.reps ?? 0,
    journalEntries: journal,
  };
}

/** Evaluates all rules, persists progress, returns newly unlocked definitions. */
export async function checkAchievements(tx: Tx, userId: string, ctx: { localHour?: number; daysAway?: number } = {}): Promise<AchievementDef[]> {
  const rows = await tx.userAchievement.findMany({ where: { userId } });
  const unlocked = new Set(rows.filter((r) => r.unlockedAt).map((r) => r.achievementId));
  const stats = await collectStats(tx, userId, ctx);
  const evals = evaluate(achievements, stats, unlocked);
  const now = new Date();
  const fresh: AchievementDef[] = [];
  for (const e of evals) {
    const prev = rows.find((r) => r.achievementId === e.id);
    if (!e.unlocked && (prev?.progress ?? 0) === e.progress) continue;
    await tx.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: e.id } },
      create: { userId, achievementId: e.id, progress: e.progress, unlockedAt: e.unlocked ? now : null },
      update: { progress: e.progress, unlockedAt: e.unlocked ? now : null },
    });
    if (e.unlocked) fresh.push(achievementById.get(e.id)!);
  }
  return fresh;
}
