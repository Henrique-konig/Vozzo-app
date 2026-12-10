import "server-only";
import { db } from "../db";
import { content, courseLessons } from "../content";
import { expectedAnswer, pickedOption } from "../domain/answer-check";
import { buildDailyLesson } from "../domain/daily-lesson";
import { isMastered, retrievability } from "../domain/srs";
import { completedLessonIds, lessonPath } from "./lesson";
import { addDays, daysBetween, localDate } from "../domain/dates";

/** itemId → exercise ids from lessons the user has already seen (or unit 1). */
function exercisesByItem(courseId: string, allowedLessons: Set<string>) {
  const map = new Map<string, string[]>();
  for (const ex of Object.values(content.exercises)) {
    if (!ex.id.startsWith(`${courseId}.`) || !allowedLessons.has(ex.lessonId)) continue;
    for (const item of ex.itemIds) map.set(item, [...(map.get(item) ?? []), ex.id]);
  }
  return map;
}

export async function dailyExerciseIds(userId: string, courseId: string, minutes: 5 | 10 | 15, now = new Date()) {
  const { done, current } = await lessonPath(userId, courseId);
  const seenLessons = done; // CEFR path and professional tracks
  const nextLesson = current ? content.lessons[current] : undefined;
  const cards = await db.reviewCard.findMany({
    where: { userId, suspended: false, itemId: { startsWith: `${courseId}.` }, OR: [{ due: { lte: now } }, { pinned: true }] },
    orderBy: { due: "asc" },
    take: 200,
  });
  const allowed = new Set([...seenLessons, ...(nextLesson ? [nextLesson.id] : [])]);
  return buildDailyLesson({
    dueCards: cards.map((c) => ({ itemId: c.itemId, retrievability: retrievability(c, now), wrongCount: c.wrongCount, pinned: c.pinned })),
    exercisesByItem: exercisesByItem(courseId, allowed),
    newExercises: nextLesson ? nextLesson.exerciseIds : [],
    minutes,
  });
}

/** Words missed or swapped ("Não sei") and seen in the last 7 days. */
const mistakesWhere = (userId: string, courseId: string, now: Date) => ({
  userId,
  suspended: false,
  itemId: { startsWith: `${courseId}.` },
  wrongCount: { gt: 0 },
  lastReview: { gte: new Date(now.getTime() - 7 * 86_400_000) },
});

export const weekMistakesCount = (userId: string, courseId: string, now = new Date()) => db.reviewCard.count({ where: mistakesWhere(userId, courseId, now) });

/** Review-only session: due cards (no new content), or this week's mistakes even if not due yet. */
export async function reviewExerciseIds(userId: string, courseId: string, now = new Date(), mistakes = false) {
  const done = await completedLessonIds(userId, courseId);
  const cards = await db.reviewCard.findMany({
    where: mistakes ? mistakesWhere(userId, courseId, now) : { userId, suspended: false, itemId: { startsWith: `${courseId}.` }, due: { lte: now } },
    orderBy: mistakes ? { lastReview: "desc" } : { due: "asc" },
    take: 100,
  });
  return buildDailyLesson({
    dueCards: cards.map((c) => ({ itemId: c.itemId, retrievability: retrievability(c, now), wrongCount: c.wrongCount, pinned: c.pinned })),
    exercisesByItem: exercisesByItem(courseId, done.size ? done : new Set(courseLessons(courseId).slice(0, 1).map((l) => l.id))),
    newExercises: [],
    minutes: 10,
  });
}

export type MemoryItem = {
  itemId: string;
  term: string;
  translation: string;
  example?: string;
  level: string;
  strength: number; // 0–100
  due: Date;
  reps: number;
  lapses: number;
  wrongCount: number;
  mastered: boolean;
  pinned: boolean;
  suspended: boolean;
  audio: string;
};

/** D1 — the user's memory map. */
export async function memoryMap(userId: string, courseId: string, timeZone = "UTC", now = new Date()) {
  const cards = await db.reviewCard.findMany({ where: { userId, itemId: { startsWith: `${courseId}.` } } });
  const items: MemoryItem[] = cards
    .filter((c) => content.items[c.itemId])
    .map((c) => {
      const it = content.items[c.itemId];
      return {
        itemId: c.itemId,
        term: it.term,
        translation: it.translation,
        example: it.example,
        level: it.level,
        strength: c.suspended ? 100 : Math.round(retrievability(c, now) * 100),
        due: c.due,
        reps: c.reps,
        lapses: c.lapses,
        wrongCount: c.wrongCount,
        mastered: isMastered(c),
        pinned: c.pinned,
        suspended: c.suspended,
        audio: it.audio,
      };
    });
  const tomorrow = new Date(now.getTime() + 86_400_000);
  const forgettingTomorrow = cards.filter((c) => !c.suspended && retrievability(c, tomorrow) < 0.9 && retrievability(c, now) >= 0.9).length;
  const byLevel: Record<string, { total: number; mastered: number }> = {};
  for (const i of items) {
    byLevel[i.level] ??= { total: 0, mastered: 0 };
    byLevel[i.level].total++;
    if (i.mastered) byLevel[i.level].mastered++;
  }
  // Reviews due on each of the next 7 local days (today includes what is already late).
  const today = localDate(now, timeZone);
  const forecast = Array.from({ length: 7 }, (_, i) => ({ date: addDays(today, i), count: 0 }));
  for (const c of cards) {
    if (c.suspended) continue;
    const day = Math.max(0, daysBetween(today, localDate(c.due, timeZone)));
    if (day < 7) forecast[day].count++;
  }
  return {
    items: items.sort((a, b) => a.strength - b.strength),
    forecast,
    dueNow: cards.filter((c) => !c.suspended && c.due <= now).length,
    forgettingTomorrow,
    byLevel,
  };
}

/** Mistake notebook grouped by tag (D2/Phase 4). */
export async function mistakeNotebook(userId: string, courseId: string) {
  const answers = await db.exerciseAnswer.findMany({
    where: { result: "wrong", attempt: { userId, courseId } },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: { exerciseId: true, errorKey: true, answer: true, createdAt: true },
  });
  const groups = new Map<string, { tag: string; note?: string; contrast?: string; entries: { exerciseId: string; prompt: string; correct: string; given: string; errorKey?: string }[] }>();
  const grammar = new Map(Object.values(content.units).flatMap((u) => u.grammar.map((g) => [g.key, g] as const)));
  for (const a of answers) {
    const ex = content.exercises[a.exerciseId];
    if (!ex) continue;
    const tag = ex.tags[0];
    const g = groups.get(tag) ?? { tag, note: grammar.get(tag)?.note, contrast: grammar.get(tag)?.contrast, entries: [] };
    if (g.entries.some((e) => e.exerciseId === ex.id)) continue;
    const given = a.answer as { text?: string; tokens?: string[]; index?: number };
    const prompt = "prompt" in ex && ex.prompt && "text" in ex.prompt ? ex.prompt.text : "🎧";
    const correct = expectedAnswer(ex);
    const givenText = given.text ?? given.tokens?.join(" ") ?? (given.index !== undefined ? pickedOption(ex, given.index) : "");
    g.entries.push({ exerciseId: ex.id, prompt, correct, given: givenText ?? "", errorKey: a.errorKey ?? undefined });
    groups.set(tag, g);
  }
  return [...groups.values()].sort((a, b) => b.entries.length - a.entries.length);
}

/** Words waiting for review now (for the home tile). */
export function dueCount(userId: string, courseId: string, now = new Date()) {
  return db.reviewCard.count({ where: { userId, suspended: false, itemId: { startsWith: `${courseId}.` }, due: { lte: now } } });
}

/** Which of these items the user is learning or has mastered (absent = not seen yet). */
export async function wordStates(userId: string, itemIds: string[]) {
  const cards = await db.reviewCard.findMany({ where: { userId, itemId: { in: itemIds } } });
  return new Map(cards.map((c) => [c.itemId, isMastered(c) ? ("mastered" as const) : ("learning" as const)]));
}

/** When the next card comes due (null: nothing scheduled). */
export async function nextReviewAt(userId: string, courseId: string) {
  const c = await db.reviewCard.findFirst({
    where: { userId, suspended: false, itemId: { startsWith: `${courseId}.` } },
    orderBy: { due: "asc" },
    select: { due: true },
  });
  return c?.due ?? null;
}
