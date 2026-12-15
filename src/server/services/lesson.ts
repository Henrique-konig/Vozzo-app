import "server-only";
import { accentFor, courseLang } from "@/lib/courses";
import { glossKey, tappableWords, type GlossSide } from "@/lib/gloss";
import { db } from "../db";
import { commonErrorsFor, content, courseLessons, getExercise, getLesson, trackOf } from "../content";
import { toPublic, type PublicExercise } from "../content/public";
import { checkAnswer, type Answer } from "../domain/answer-check";
import { localDate } from "../domain/dates";
import { lookupGloss } from "../domain/gloss";
import { gradeFor, newCard, review } from "../domain/srs";
import { unlockState } from "../domain/unlock";
import { easierExercise } from "../domain/swap";
import { cappedReviewXp, isSuspicious, lessonXp, type ScoredAnswer } from "../domain/xp";
import { applyActivity, type ActivityResult } from "./progress";

export type AttemptKind = "lesson" | "daily" | "review";
export class LessonError extends Error {}

export async function completedLessonIds(userId: string, courseId: string): Promise<Set<string>> {
  const rows = await db.lessonAttempt.findMany({
    where: { userId, courseId, kind: "lesson", completedAt: { not: null } },
    select: { lessonId: true },
    distinct: ["lessonId"],
  });
  return new Set(rows.map((r) => r.lessonId!).filter(Boolean));
}

/** A lesson is open when it's the first one or the previous one was completed. */
/** Completed lessons + what is open now, honoring the level from placement/weekly exam. */
export async function lessonPath(userId: string, courseId: string, track?: string) {
  const [done, enrollment] = await Promise.all([
    completedLessonIds(userId, courseId),
    db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } }, select: { estimatedLevel: true } }),
  ]);
  const path = courseLessons(courseId, track).map((l) => ({ id: l.id, level: content.units[l.unitId].level }));
  return { done, ...unlockState(path, done, enrollment?.estimatedLevel ?? "A1") };
}

export async function startAttempt(userId: string, opts: { kind: AttemptKind; courseId: string; lessonId?: string; exerciseIds?: string[] }) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { accent: true } });
  let exerciseIds = opts.exerciseIds ?? [];
  if (opts.kind === "lesson") {
    const lesson = opts.lessonId ? getLesson(opts.lessonId) : undefined;
    if (!lesson || !lesson.id.startsWith(`${opts.courseId}.`)) throw new LessonError("Lição não encontrada");
    if (!(await lessonPath(userId, opts.courseId, trackOf(lesson.id))).unlocked.has(lesson.id)) throw new LessonError("Complete a lição anterior primeiro");
    exerciseIds = lesson.exerciseIds;
  }
  if (!exerciseIds.length || exerciseIds.some((id) => !getExercise(id))) throw new LessonError("Nada para praticar agora");

  const attempt = await db.lessonAttempt.create({
    data: { userId, courseId: opts.courseId, lessonId: opts.lessonId ?? null, kind: opts.kind, exerciseIds },
  });
  const inSession = new Set(exerciseIds);
  const exercises: PublicExercise[] = exerciseIds.map((id) => ({
    ...toPublic(getExercise(id), opts.courseId, accentFor(opts.courseId, user.accent)),
    canSwap: !!findEasier(getExercise(id), inSession),
  }));
  return { attemptId: attempt.id, exercises };
}

export async function submitAnswer(userId: string, args: { attemptId: string; exerciseId: string; answer: Answer; timeMs: number }) {
  const attempt = await db.lessonAttempt.findUnique({ where: { id: args.attemptId } });
  if (!attempt || attempt.userId !== userId) throw new LessonError("Tentativa não encontrada");
  if (attempt.completedAt) throw new LessonError("Lição já concluída");
  if (!(attempt.exerciseIds as string[]).includes(args.exerciseId)) throw new LessonError("Exercício fora desta lição");

  const ex = getExercise(args.exerciseId);
  const outcome = checkAnswer(ex, args.answer, commonErrorsFor(attempt.courseId), courseLang(attempt.courseId));
  const firstTry = !(await db.exerciseAnswer.findFirst({ where: { attemptId: attempt.id, exerciseId: ex.id }, select: { id: true } }));
  const suspicious = isSuspicious(ex.type, args.timeMs);
  const now = new Date();

  await db.$transaction(async (tx) => {
    await tx.exerciseAnswer.create({
      data: {
        attemptId: attempt.id,
        exerciseId: ex.id,
        answer: args.answer,
        result: outcome.result,
        errorKey: outcome.errorKey,
        timeMs: Math.max(0, Math.round(args.timeMs)),
        suspicious,
      },
    });
    if (!firstTry || suspicious) return;
    // SRS: one review per item per first attempt.
    for (const itemId of ex.itemIds) {
      const existing = await tx.reviewCard.findUnique({ where: { userId_itemId: { userId, itemId } } });
      if (existing?.suspended) continue;
      // A right answer after peeking at a word's translation is graded as "almost": the word comes back sooner.
      const grade = outcome.result === "correct" && (attempt.hints as string[]).includes(ex.id) ? "almost" : outcome.result;
      const next = review(existing ?? newCard(now), gradeFor(grade, true), now);
      const wrong = outcome.result === "wrong" ? 1 : 0;
      await tx.reviewCard.upsert({
        where: { userId_itemId: { userId, itemId } },
        create: { userId, itemId, ...next, wrongCount: wrong },
        update: { ...next, wrongCount: { increment: wrong } },
      });
    }
  });

  const err = outcome.errorKey ? commonErrorsFor(attempt.courseId).find((e) => e.key === outcome.errorKey) : undefined;
  return {
    ...outcome,
    firstTry,
    explanation: ex.explanation,
    commonError: err && { title: err.title, explanation: err.explanation },
  };
}

/**
 * "Não sei": swaps an unanswered exercise for an easier one from the same unit (same words when possible).
 * No XP penalty, but its words come back sooner in review: not knowing them is real information.
 */
export async function swapExercise(userId: string, args: { attemptId: string; exerciseId: string }) {
  const attempt = await db.lessonAttempt.findUnique({ where: { id: args.attemptId }, include: { user: { select: { accent: true } } } });
  if (!attempt || attempt.userId !== userId) throw new LessonError("Tentativa não encontrada");
  if (attempt.completedAt) throw new LessonError("Lição já concluída");
  const ids = attempt.exerciseIds as string[];
  const at = ids.indexOf(args.exerciseId);
  if (at < 0) throw new LessonError("Exercício fora desta lição");
  if (await db.exerciseAnswer.findFirst({ where: { attemptId: attempt.id, exerciseId: args.exerciseId }, select: { id: true } }))
    throw new LessonError("Esse você já respondeu");

  const ex = getExercise(args.exerciseId);
  const easier = findEasier(ex, new Set(ids));
  if (!easier) throw new LessonError("Essa já é das mais fáceis. Tente, errar não tira nada.");

  const now = new Date();
  await db.$transaction(async (tx) => {
    const { count } = await tx.lessonAttempt.updateMany({
      where: { id: attempt.id, completedAt: null },
      data: { exerciseIds: ids.map((id, i) => (i === at ? easier.id : id)) },
    });
    if (count === 0) throw new LessonError("Lição já concluída");
    for (const itemId of ex.itemIds) {
      const existing = await tx.reviewCard.findUnique({ where: { userId_itemId: { userId, itemId } } });
      if (existing?.suspended) continue;
      const next = review(existing ?? newCard(now), gradeFor("wrong", true), now);
      await tx.reviewCard.upsert({ where: { userId_itemId: { userId, itemId } }, create: { userId, itemId, ...next, wrongCount: 1 }, update: { ...next, wrongCount: { increment: 1 } } });
    }
  });
  const after = new Set(ids.map((id, i) => (i === at ? easier.id : id)));
  return { ...toPublic(easier, attempt.courseId, accentFor(attempt.courseId, attempt.user.accent)), canSwap: !!findEasier(easier, after) };
}

/** Candidates come from the exercise's own unit, so the swap stays on topic. */
function findEasier(ex: ReturnType<typeof getExercise>, inSession: Set<string>) {
  const unit = content.units[getLesson(ex.lessonId)!.unitId];
  return easierExercise(ex, unit.lessonIds.flatMap((l) => getLesson(l)!.exerciseIds.map(getExercise)), inSession);
}

export type LessonSummary = {
  xp: ReturnType<typeof lessonXp> & { awarded: number };
  activity: ActivityResult;
  mistakes: { exerciseId: string; correctAnswer?: string }[];
};

export async function completeAttempt(userId: string, attemptId: string): Promise<LessonSummary> {
  const attempt = await db.lessonAttempt.findUnique({ where: { id: attemptId }, include: { answers: { orderBy: { createdAt: "asc" } } } });
  if (!attempt || attempt.userId !== userId) throw new LessonError("Tentativa não encontrada");
  if (attempt.completedAt) throw new LessonError("Lição já concluída");
  const ids = attempt.exerciseIds as string[];
  const answeredOk = new Set(attempt.answers.filter((a) => a.result !== "wrong").map((a) => a.exerciseId));
  const answered = new Set(attempt.answers.map((a) => a.exerciseId));
  // D8: errors never block; but every exercise must have been attempted.
  if (ids.some((id) => !answered.has(id))) throw new LessonError("Responda todos os exercícios");

  const seen = new Set<string>();
  const hints = new Set(attempt.hints as string[]);
  const scored: ScoredAnswer[] = attempt.answers.map((a) => {
    const firstTry = !seen.has(a.exerciseId);
    seen.add(a.exerciseId);
    return { exerciseId: a.exerciseId, result: a.result as ScoredAnswer["result"], firstTry, suspicious: a.suspicious, hinted: hints.has(a.exerciseId) };
  });
  const xp = lessonXp(scored);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  const now = new Date();
  const today = localDate(now, user.timezone);
  const minutes = Math.max(1, Math.round((now.getTime() - attempt.startedAt.getTime()) / 60000));

  return db.$transaction(async (tx) => {
    let awarded = xp.total;
    let reviewXp = 0;
    if (attempt.kind === "review") {
      const day = await tx.dailyActivity.findUnique({ where: { userId_localDate: { userId, localDate: today } } });
      awarded = cappedReviewXp(xp.total, day?.reviewXp ?? 0);
      reviewXp = awarded;
    }
    // Guard against double completion in a race.
    const { count } = await tx.lessonAttempt.updateMany({
      where: { id: attempt.id, completedAt: null },
      data: { completedAt: now, accuracy: xp.accuracy, xpEarned: awarded, perfect: xp.isPerfect },
    });
    if (count === 0) throw new LessonError("Lição já concluída");
    const activity = await applyActivity(tx, {
      userId,
      courseId: attempt.courseId,
      xp: awarded,
      reviewXp,
      minutes: Math.min(minutes, 60),
      countsForStreak: attempt.kind !== "review",
      at: now,
      timezone: user.timezone,
      today,
    });
    const mistakes = ids
      .filter((id) => scored.some((s) => s.exerciseId === id && s.firstTry && s.result === "wrong"))
      .map((exerciseId) => ({ exerciseId }));
    return { xp: { ...xp, awarded }, activity, mistakes: answeredOk.size ? mistakes : [] };
  });
}

export { content };

/**
 * Tap-a-word: the translation of one word of the exercise prompt. Before the answer it counts as a hint
 * (no first-try XP, no perfect, the word comes back sooner); after the answer it is free.
 */
export async function lookupWord(userId: string, args: { attemptId: string; exerciseId: string; word: string; side: GlossSide }) {
  const attempt = await db.lessonAttempt.findUnique({ where: { id: args.attemptId }, select: { userId: true, completedAt: true, exerciseIds: true, courseId: true } });
  if (!attempt || attempt.userId !== userId) throw new LessonError("Tentativa não encontrada");
  if (attempt.completedAt) throw new LessonError("Lição já concluída");
  if (!(attempt.exerciseIds as string[]).includes(args.exerciseId)) throw new LessonError("Exercício fora desta lição");
  const ex = getExercise(args.exerciseId);
  const key = glossKey(args.word);
  const prompt = "text" in ex.prompt ? ex.prompt.text : "";
  if (!tappableWords(ex.type, prompt).some((w) => glossKey(w.word) === key)) throw new LessonError("Palavra fora do enunciado");

  const hit = lookupGloss(content.glossary[attempt.courseId], args.word, args.side);
  if (!hit) return { gloss: null };
  const answered = await db.exerciseAnswer.findFirst({ where: { attemptId: args.attemptId, exerciseId: ex.id }, select: { id: true } });
  if (!answered) {
    await db.$executeRaw`UPDATE "LessonAttempt" SET "hints" = "hints" || to_jsonb(${ex.id}::text) WHERE "id" = ${args.attemptId} AND NOT ("hints" ? ${ex.id})`;
  }
  return { gloss: hit.gloss, word: hit.word, hinted: !answered };
}
