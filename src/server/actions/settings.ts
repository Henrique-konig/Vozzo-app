"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth, requireUserId } from "../auth";
import { headers } from "next/headers";
import { db } from "../db";
import { TRACKS } from "../content/schema";
import { isValidTimeZone } from "../domain/dates";
import { USERNAME_RE } from "../domain/username";
import { LessonError } from "../services/lesson";
import { enforce } from "../services/rate-limit";
import { ensureEnrollment } from "../services/user";
import { run } from "./result";

const ACCENTS = ["en-US", "en-GB", "en-AU"] as const;

const profileSchema = z.object({
  name: z.string().trim().min(1).max(50),
  username: z.string().trim().toLowerCase().regex(USERNAME_RE, "Use 3–20 letras minúsculas, números ou _"),
  bio: z.string().trim().max(160).optional().transform((v) => v || null),
  timezone: z.string().refine(isValidTimeZone, "Fuso inválido"),
  isPublic: z.boolean(),
  dailyXpGoal: z.number().int().min(10).max(200),
  goal: z.enum(TRACKS).nullable(),
  accent: z.enum(ACCENTS),
  soundOn: z.boolean(),
  reminderHour: z.number().int().min(0).max(23).nullable(),
});
export type ProfileInput = z.input<typeof profileSchema>;

export async function updateProfileAction(input: ProfileInput) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`profile:${userId}`, 20, 60);
    const data = profileSchema.parse(input);
    const taken = await db.user.findFirst({ where: { username: data.username, id: { not: userId } }, select: { id: true } });
    if (taken) throw new LessonError("Esse nome de usuário já está em uso");
    await db.user.update({ where: { id: userId }, data });
    revalidatePath("/", "layout");
    return null;
  });
}

export async function completeOnboardingAction(input: { goal: string | null; dailyXpGoal: number; timezone: string; accent: string }) {
  return run(async () => {
    const userId = await requireUserId();
    const d = z
      .object({ goal: z.enum(TRACKS).nullable(), dailyXpGoal: z.number().int().min(10).max(200), timezone: z.string().refine(isValidTimeZone), accent: z.enum(ACCENTS) })
      .parse(input);
    await db.user.update({ where: { id: userId }, data: { ...d, onboarded: true } });
    await ensureEnrollment(userId);
    return null;
  });
}

export async function setCardFlagAction(input: { itemId: string; pinned?: boolean; suspended?: boolean }) {
  return run(async () => {
    const userId = await requireUserId();
    const d = z.object({ itemId: z.string().max(120), pinned: z.boolean().optional(), suspended: z.boolean().optional() }).parse(input);
    await db.reviewCard.updateMany({ where: { userId, itemId: d.itemId }, data: { pinned: d.pinned, suspended: d.suspended } });
    revalidatePath("/memory");
    return null;
  });
}

/** LGPD: full export of the user's data as JSON. */
export async function exportDataAction() {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`export:${userId}`, 3, 3600);
    return db.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        enrollments: true, attempts: { include: { answers: true } }, cards: true, activities: true, streak: true, achievements: true,
        examAttempts: true, following: true, followers: true, journal: true, pronunciation: true, imports: true,
      },
    });
  });
}

/** LGPD: delete the account and everything linked to it (cascades). */
export async function deleteAccountAction(confirm: string) {
  const userId = await requireUserId();
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { username: true } });
  if (confirm !== user.username) return { ok: false as const, error: "Digite seu nome de usuário para confirmar" };
  await auth.api.signOut({ headers: await headers() }).catch(() => null);
  await db.report.deleteMany({ where: { OR: [{ reporterId: userId }, { targetUserId: userId }] } });
  await db.user.delete({ where: { id: userId } });
  redirect("/");
}

export async function markAchievementsSeenAction() {
  return run(async () => {
    const userId = await requireUserId();
    await db.userAchievement.updateMany({ where: { userId, seen: false, unlockedAt: { not: null } }, data: { seen: true } });
    return null;
  });
}
