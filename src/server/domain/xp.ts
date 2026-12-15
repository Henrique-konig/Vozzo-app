import type { AnswerResult } from "./answer-check";

export const LESSON_BASE_XP = 10;
export const PERFECT_BONUS = 5;
export const COMBO_STEP = 5; // +2 XP for every 5 first-try answers in a row
export const COMBO_BONUS = 2;
export const REVIEW_DAILY_CAP = 50;
export const MIN_TYPING_MS = 400;

export type ScoredAnswer = { exerciseId: string; result: AnswerResult; firstTry: boolean; suspicious: boolean; hinted?: boolean };

/** Answers whose time is humanly impossible for a typed exercise. */
export function isSuspicious(type: string, timeMs: number): boolean {
  const typed = type === "TRANSLATE_TYPE" || type === "LISTEN_TYPE" || type === "FILL_BLANK";
  return typed && timeMs < MIN_TYPING_MS;
}

export type LessonXp = { total: number; base: number; firstTry: number; perfect: number; combo: number; accuracy: number; isPerfect: boolean };

/**
 * XP for a completed lesson. Only first attempts at each exercise count toward accuracy.
 * Errors reduce XP but never block (D8).
 * A right answer after tapping a word for its translation counts for accuracy but earns no first-try XP, combo or perfect.
 */
export function lessonXp(answers: ScoredAnswer[]): LessonXp {
  const first = answers.filter((a) => a.firstTry);
  const okFirst = first.filter((a) => a.result !== "wrong" && !a.suspicious);
  const accuracy = first.length ? okFirst.length / first.length : 0;
  const earned = okFirst.filter((a) => !a.hinted);
  const isPerfect = first.length > 0 && earned.length === first.length;

  let run = 0;
  let combo = 0;
  for (const a of first) {
    if (a.result !== "wrong" && !a.suspicious && !a.hinted) {
      run++;
      if (run % COMBO_STEP === 0) combo += COMBO_BONUS;
    } else run = 0;
  }
  const allSuspicious = first.length > 0 && first.every((a) => a.suspicious);
  const base = allSuspicious ? 0 : LESSON_BASE_XP;
  const perfect = isPerfect ? PERFECT_BONUS : 0;
  return { total: base + earned.length + perfect + combo, base, firstTry: earned.length, perfect, combo, accuracy, isPerfect };
}

/** Review XP respects a daily cap to avoid farming. */
export function cappedReviewXp(earned: number, alreadyToday: number): number {
  return Math.max(0, Math.min(earned, REVIEW_DAILY_CAP - alreadyToday));
}
