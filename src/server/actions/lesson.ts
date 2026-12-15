"use server";
import { z } from "zod";
import { requireUserId } from "../auth";
import { completeAttempt, LessonError, lookupWord, startAttempt, submitAnswer, swapExercise } from "../services/lesson";
import { dailyExerciseIds, reviewExerciseIds } from "../services/review";
import { enforce } from "../services/rate-limit";
import { activeCourse, ensureEnrollment } from "../services/user";
import { run } from "./result";

const answerSchema = z.object({
  text: z.string().max(500).optional(),
  tokens: z.array(z.string().max(60)).max(40).optional(),
  index: z.number().int().min(0).max(10).optional(),
  pairs: z.array(z.tuple([z.string().max(100), z.string().max(100)])).max(10).optional(),
});

export async function startLessonAction(lessonId: string) {
  return run(async () => {
    const userId = await requireUserId();
    const { courseId } = await activeCourse(userId);
    await ensureEnrollment(userId, courseId);
    return startAttempt(userId, { kind: "lesson", courseId, lessonId: z.string().max(80).parse(lessonId) });
  });
}

export async function startDailyAction(minutes: number) {
  return run(async () => {
    const userId = await requireUserId();
    const { courseId } = await activeCourse(userId);
    await ensureEnrollment(userId, courseId);
    const m = z.union([z.literal(5), z.literal(10), z.literal(15)]).parse(minutes);
    return startAttempt(userId, { kind: "daily", courseId, exerciseIds: await dailyExerciseIds(userId, courseId, m) });
  });
}

export async function startReviewAction(mode?: "mistakes") {
  return run(async () => {
    const userId = await requireUserId();
    const { courseId } = await activeCourse(userId);
    const ids = await reviewExerciseIds(userId, courseId, new Date(), z.literal("mistakes").optional().parse(mode) === "mistakes");
    if (!ids.length) throw new LessonError("Nada para revisar agora — volte mais tarde!");
    return startAttempt(userId, { kind: "review", courseId, exerciseIds: ids });
  });
}

export async function submitAnswerAction(input: { attemptId: string; exerciseId: string; answer: unknown; timeMs: number }) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`answer:${userId}`, 120, 60);
    const args = z
      .object({ attemptId: z.string().max(40), exerciseId: z.string().max(80), answer: answerSchema, timeMs: z.number().min(0).max(3_600_000) })
      .parse(input);
    return submitAnswer(userId, args);
  });
}

export async function swapExerciseAction(input: { attemptId: string; exerciseId: string }) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`swap:${userId}`, 60, 3600);
    return swapExercise(userId, z.object({ attemptId: z.string().max(40), exerciseId: z.string().max(80) }).parse(input));
  });
}

export async function completeLessonAction(attemptId: string) {
  return run(async () => completeAttempt(await requireUserId(), z.string().max(40).parse(attemptId)));
}

const lookupSchema = z.object({
  attemptId: z.string().max(40),
  exerciseId: z.string().max(80),
  word: z.string().min(1).max(60),
  side: z.enum(["target", "pt"]),
});

export async function lookupWordAction(input: z.input<typeof lookupSchema>) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`gloss:${userId}`, 120, 60);
    return lookupWord(userId, lookupSchema.parse(input));
  });
}
