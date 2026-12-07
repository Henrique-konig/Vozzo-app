"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "../auth";
import { db } from "../db";
import { checkAchievements } from "../services/achievements";
import { LessonError } from "../services/lesson";
import { enforce } from "../services/rate-limit";
import { searchPeople } from "../services/social";
import { run } from "./result";

export async function followAction(targetId: string, follow: boolean) {
  return run(async () => {
    const userId = await requireUserId();
    const id = z.string().max(40).parse(targetId);
    if (id === userId) throw new LessonError("Você não pode seguir a si mesmo");
    await enforce(`follow:${userId}`, 30, 60);
    if (follow) {
      await db.follow.upsert({ where: { followerId_followingId: { followerId: userId, followingId: id } }, create: { followerId: userId, followingId: id }, update: {} });
      await db.$transaction(async (tx) => {
        await checkAchievements(tx, userId);
        await checkAchievements(tx, id);
      });
    } else {
      await db.follow.deleteMany({ where: { followerId: userId, followingId: id } });
    }
    revalidatePath("/people");
    return { following: follow };
  });
}

export async function searchPeopleAction(q: string) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`search:${userId}`, 30, 60);
    return searchPeople(z.string().max(40).parse(q), userId);
  });
}

export async function reportUserAction(input: { targetUserId: string; reason: string }) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`report:${userId}`, 5, 3600);
    const r = z.object({ targetUserId: z.string().max(40), reason: z.string().trim().min(3).max(500) }).parse(input);
    await db.report.create({ data: { reporterId: userId, targetUserId: r.targetUserId, reason: r.reason } });
    return null;
  });
}
