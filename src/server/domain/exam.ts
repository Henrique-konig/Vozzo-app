import type { CefrLevel, Skill } from "../content/schema";
import { CEFR } from "../content/schema";
import type { AnswerResult } from "./answer-check";

export type PoolExercise = { id: string; level: CefrLevel; skill: Skill };
export const EXAM_SIZE = 24;
export const ABOVE_SHARE = 0.2;
/** Level-up rule (also shown on /exam): scores at the current level and above it, and the minimum answers above. */
export const LEVEL_UP = { atLevel: 0.85, above: 0.7, minAbove: 3 } as const;

function shuffle<T>(a: T[], random: () => number): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Spread picks across skills so every skill gets a score. */
function pickBalanced(pool: PoolExercise[], n: number, random: () => number): PoolExercise[] {
  const bySkill = new Map<Skill, PoolExercise[]>();
  for (const e of shuffle(pool, random)) bySkill.set(e.skill, [...(bySkill.get(e.skill) ?? []), e]);
  const out: PoolExercise[] = [];
  while (out.length < n && [...bySkill.values()].some((l) => l.length)) {
    for (const list of bySkill.values()) if (list.length && out.length < n) out.push(list.shift()!);
  }
  return out;
}

/**
 * Weekly exam: ~80% from what was studied (this week first, then review), ~20% from the level above.
 * Never repeats an exercise.
 */
export function buildWeeklyExam(opts: {
  studiedThisWeek: PoolExercise[];
  studiedBefore: PoolExercise[];
  aboveLevel: PoolExercise[];
  size?: number;
  random?: () => number;
}): string[] {
  const { size = EXAM_SIZE, random = Math.random } = opts;
  const aboveN = Math.min(opts.aboveLevel.length, Math.round(size * ABOVE_SHARE));
  const above = pickBalanced(opts.aboveLevel, aboveN, random);
  const weekN = Math.min(opts.studiedThisWeek.length, Math.round((size - aboveN) * 0.6));
  const week = pickBalanced(opts.studiedThisWeek, weekN, random);
  const seen = new Set([...above, ...week].map((e) => e.id));
  const rest = pickBalanced(opts.studiedBefore.filter((e) => !seen.has(e.id)), size - above.length - week.length, random);
  return shuffle([...week, ...rest, ...above], random).map((e) => e.id);
}

export type ExamAnswer = { exerciseId: string; level: CefrLevel; skill: Skill; result: AnswerResult };
export type ExamReport = { score: number; skillScores: Partial<Record<Skill, number>>; levelAfter: CefrLevel };

const points = (r: AnswerResult) => (r === "correct" ? 1 : r === "almost" ? 0.75 : 0);

/** Score + per-skill scores + recalibrated CEFR level. */
export function gradeExam(answers: ExamAnswer[], levelBefore: CefrLevel): ExamReport {
  const avg = (list: ExamAnswer[]) => (list.length ? list.reduce((s, a) => s + points(a.result), 0) / list.length : 0);
  const skillScores: Partial<Record<Skill, number>> = {};
  for (const skill of new Set(answers.map((a) => a.skill))) skillScores[skill] = avg(answers.filter((a) => a.skill === skill));

  const idx = CEFR.indexOf(levelBefore);
  const atLevel = answers.filter((a) => CEFR.indexOf(a.level) <= idx);
  const above = answers.filter((a) => CEFR.indexOf(a.level) > idx);
  let levelAfter = levelBefore;
  if (above.length >= LEVEL_UP.minAbove && avg(above) >= LEVEL_UP.above && avg(atLevel) >= LEVEL_UP.atLevel && idx < CEFR.length - 1) levelAfter = CEFR[idx + 1];
  else if (atLevel.length >= 8 && avg(atLevel) < 0.35 && idx > 0) levelAfter = CEFR[idx - 1];
  return { score: avg(answers), skillScores, levelAfter };
}

// ---------- Placement (adaptive) ----------
export const PLACEMENT_PER_LEVEL = 5;
export const PLACEMENT_PASS = 4;
export const PLACEMENT_MAX = PLACEMENT_PER_LEVEL * CEFR.length;

export type PlacementState = { level: CefrLevel; answers: { level: CefrLevel; correct: boolean }[] };
export type PlacementStep = { done: false; level: CefrLevel } | { done: true; estimated: CefrLevel };

/** Next step: ask at `level` until 5 answers; ≥4 correct goes up, otherwise stop. */
export function placementNext(s: PlacementState, availableLevels: CefrLevel[]): PlacementStep {
  const atLevel = s.answers.filter((a) => a.level === s.level);
  if (s.answers.length >= PLACEMENT_MAX) return { done: true, estimated: s.level };
  if (atLevel.length < PLACEMENT_PER_LEVEL) return { done: false, level: s.level };
  const passed = atLevel.filter((a) => a.correct).length >= PLACEMENT_PASS;
  const next = CEFR[CEFR.indexOf(s.level) + 1];
  if (passed && next && availableLevels.includes(next)) return { done: false, level: next };
  // Passed the highest level we have content for → place there; failed → stay at the previous level reached.
  return { done: true, estimated: s.level };
}
