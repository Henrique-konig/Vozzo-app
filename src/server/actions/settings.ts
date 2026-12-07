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
import { content } from "../content";
import { ALL_ACCENTS, accentFor, isCourseId, type CourseId } from "@/lib/courses";
import { run } from "./result";

const accentSchema = z.string().refine((a) => ALL_ACCENTS.includes(a), "Sotaque inválido");
const courseSchema = z.string().refine((c): c is CourseId => isCourseId(c) && !!content.courses[c], "Curso indisponível");

const profileSchema = z.object({
  name: z.string().trim().min(1).max(50),
  username: z.string().trim().toLowerCase().regex(USERNAME_RE, "Use 3–20 letras minúsculas, números ou _"),
  bio: z.string().trim().max(160).optional().transform((v) => v || null),
  timezone: z.string().refine(isValidTimeZone, "Fuso inválido"),
  isPublic: z.boolean(),
  dailyXpGoal: z.number().int().min(10).max(200),
  goal: z.enum(TRACKS).nullable(),
  accent: accentSchema,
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

export async function completeOnboardingAction(input: { courseId: string; goal: string | null; dailyXpGoal: number; timezone: string; accent: string }) {
  return run(async () => {
    const userId = await requireUserId();
    const d = z
      .object({ courseId: courseSchema, goal: z.enum(TRACKS).nullable(), dailyXpGoal: z.number().int().min(10).max(200), timezone: z.string().refine(isValidTimeZone), accent: accentSchema })
      .parse(input);
    await db.user.update({ where: { id: userId }, data: { ...d, accent: accentFor(d.courseId, d.accent), onboarded: true } });
    await ensureEnrollment(userId, d.courseId);
    return null;
  });
}

/** Switches the active course; progress of every course is kept (Enrollment per course). */
export async function switchCourseAction(courseId: string) {
  return run(async () => {
    const userId = await requireUserId();
    const c = courseSchema.parse(courseId);
    const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { accent: true } });
    await db.user.update({ where: { id: userId }, data: { courseId: c, accent: accentFor(c, u.accent) } });
    const enrollment = await db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId: c } }, select: { placementDone: true } });
    await ensureEnrollment(userId, c);
    revalidatePath("/", "layout");
    return { firstTime: !enrollment };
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
