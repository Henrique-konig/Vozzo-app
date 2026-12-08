import { accentFor, courseLang } from "@/lib/courses";
import "server-only";
import { db } from "../db";
import { commonErrorsFor, content, exercisesOfLevel } from "../content";
import { toPublic } from "../content/public";
import { CEFR, type CefrLevel } from "../content/schema";
import { nextLevel } from "../content/levels";
import { checkAnswer, type Answer } from "../domain/answer-check";
import { isoWeek, localDate } from "../domain/dates";
import { PLACEMENT_PASS, PLACEMENT_PER_LEVEL, buildWeeklyExam, gradeExam, placementNext, type ExamAnswer, type PoolExercise } from "../domain/exam";
import { checkAchievements } from "./achievements";
import { LessonError } from "./lesson";

export const EXAM_BONUS_XP = 20;
type StoredAnswer = ExamAnswer;

const pool = (ids: string[]): PoolExercise[] => ids.map((id) => content.exercises[id]).filter(Boolean).map((e) => ({ id: e.id, level: e.level, skill: e.skill }));

export async function currentWeek(userId: string, now = new Date()) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  return isoWeek(localDate(now, u.timezone));
}

export async function startWeeklyExam(userId: string, courseId: string) {
  const week = await currentWeek(userId);
  const existing = await db.examAttempt.findUnique({ where: { userId_courseId_isoWeek: { userId, courseId, isoWeek: week } } });
  if (existing?.finishedAt) throw new LessonError("Você já fez a prova desta semana");
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { accent: true } });
  const enrollment = await db.enrollment.findUniqueOrThrow({ where: { userId_courseId: { userId, courseId } } });

  let attempt = existing;
  if (!attempt) {
    const weekAgo = new Date(Date.now() - 7 * 86_400_000);
    const answered = await db.exerciseAnswer.findMany({
      where: { attempt: { userId, courseId } },
      select: { exerciseId: true, createdAt: true },
      distinct: ["exerciseId"],
    });
    const thisWeek = answered.filter((a) => a.createdAt >= weekAgo).map((a) => a.exerciseId);
    const before = answered.filter((a) => a.createdAt < weekAgo).map((a) => a.exerciseId);
    const levelPool = exercisesOfLevel(courseId, enrollment.estimatedLevel).map((e) => e.id);
    const up = nextLevel(enrollment.estimatedLevel);
    const exerciseIds = buildWeeklyExam({
      studiedThisWeek: pool(thisWeek),
      studiedBefore: pool([...before, ...levelPool]),
      aboveLevel: up ? pool(exercisesOfLevel(courseId, up).map((e) => e.id)) : [],
    });
    if (exerciseIds.length < 10) throw new LessonError("Estude mais algumas lições antes da prova");
    attempt = await db.examAttempt.create({
      data: { userId, courseId, isoWeek: week, exerciseIds, levelBefore: enrollment.estimatedLevel, answers: [] },
    });
  }
  const ids = attempt.exerciseIds as string[];
  const done = new Set(((attempt.answers ?? []) as StoredAnswer[]).map((a) => a.exerciseId));
  return {
    examId: attempt.id,
    startedAt: attempt.startedAt.toISOString(),
    exercises: ids.filter((id) => !done.has(id)).map((id) => toPublic(content.exercises[id], courseId, accentFor(courseId, user.accent))),
    total: ids.length,
  };
}

/** Exam answers: graded server-side, no feedback/explanation until the end, no retries. */
export async function answerExam(userId: string, examId: string, exerciseId: string, answer: Answer) {
  const exam = await db.examAttempt.findUnique({ where: { id: examId } });
  if (!exam || exam.userId !== userId) throw new LessonError("Prova não encontrada");
  if (exam.finishedAt) throw new LessonError("Prova encerrada");
  const ids = exam.exerciseIds as string[];
  const answers = (exam.answers ?? []) as StoredAnswer[];
  if (!ids.includes(exerciseId) || answers.some((a) => a.exerciseId === exerciseId)) throw new LessonError("Questão inválida");
  const ex = content.exercises[exerciseId];
  const { result } = checkAnswer(ex, answer, commonErrorsFor(exam.courseId), courseLang(exam.courseId));
  await db.examAttempt.update({ where: { id: examId }, data: { answers: [...answers, { exerciseId, level: ex.level, skill: ex.skill, result }] } });
  return { answered: answers.length + 1, total: ids.length };
}

export async function finishExam(userId: string, examId: string) {
  const exam = await db.examAttempt.findUnique({ where: { id: examId } });
  if (!exam || exam.userId !== userId) throw new LessonError("Prova não encontrada");
  if (exam.finishedAt) return exam;
  const ids = exam.exerciseIds as string[];
  const answers = (exam.answers ?? []) as StoredAnswer[];
  // Unanswered (timeout / gave up) count as wrong.
  const all: ExamAnswer[] = ids.map((id) => answers.find((a) => a.exerciseId === id) ?? { exerciseId: id, level: content.exercises[id].level, skill: content.exercises[id].skill, result: "wrong" });
  const report = gradeExam(all, exam.levelBefore);
  return db.$transaction(async (tx) => {
    const done = await tx.examAttempt.update({
      where: { id: examId },
      data: { finishedAt: new Date(), score: report.score, skillScores: report.skillScores, levelAfter: report.levelAfter },
    });
    await tx.enrollment.update({
      where: { userId_courseId: { userId, courseId: exam.courseId } },
      data: { estimatedLevel: report.levelAfter, totalXp: { increment: Math.round(EXAM_BONUS_XP * report.score) } },
    });
    await checkAchievements(tx, userId);
    return done;
  });
}

export async function examHistory(userId: string, courseId: string) {
  return db.examAttempt.findMany({
    where: { userId, courseId, kind: "weekly", finishedAt: { not: null } },
    orderBy: { finishedAt: "desc" },
    take: 26,
  });
}

// ---------- Placement ----------
type PlacementAnswer = { exerciseId: string; level: CefrLevel; correct: boolean };

function availableLevels(courseId: string): CefrLevel[] {
  return CEFR.filter((l) => exercisesOfLevel(courseId, l).length > 0);
}

function pickPlacementExercise(courseId: string, level: CefrLevel, used: Set<string>) {
  const options = exercisesOfLevel(courseId, level).filter((e) => !used.has(e.id) && e.difficulty >= 2 && e.type !== "MATCH_PAIRS");
  return options[Math.floor(Math.random() * options.length)];
}

export async function placementStep(userId: string, courseId: string, last?: { exerciseId: string; answer: Answer }) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { accent: true } });
  let exam = await db.examAttempt.findUnique({ where: { userId_courseId_isoWeek: { userId, courseId, isoWeek: "placement" } } });
  if (!exam) {
    exam = await db.examAttempt.create({ data: { userId, courseId, kind: "placement", isoWeek: "placement", exerciseIds: [], answers: [], levelBefore: "A1" } });
  }
  const answers = (exam.answers ?? []) as PlacementAnswer[];
  if (exam.finishedAt) return { done: true as const, level: exam.levelAfter ?? "A1", ...tally(answers) };
  const served = exam.exerciseIds as string[];
  if (last) {
    if (served.at(-1) !== last.exerciseId || answers.some((a) => a.exerciseId === last.exerciseId)) throw new LessonError("Questão inválida");
    const ex = content.exercises[last.exerciseId];
    answers.push({ exerciseId: ex.id, level: ex.level, correct: checkAnswer(ex, last.answer, [], courseLang(courseId)).result !== "wrong" });
  }
  const current = (answers.at(-1)?.level ?? "A1") as CefrLevel;
  const step = placementNext({ level: current, answers }, availableLevels(courseId));
  if (step.done) {
    await db.$transaction([
      db.examAttempt.update({ where: { id: exam.id }, data: { answers, finishedAt: new Date(), levelAfter: step.estimated, score: answers.filter((a) => a.correct).length / Math.max(1, answers.length) } }),
      db.enrollment.update({ where: { userId_courseId: { userId, courseId } }, data: { estimatedLevel: step.estimated, placementDone: true } }),
    ]);
    return { done: true as const, level: step.estimated, ...tally(answers) };
  }
  const ex = pickPlacementExercise(courseId, step.level, new Set(served));
  if (!ex) return placementFinishEarly(exam.id, userId, courseId, answers, step.level);
  await db.examAttempt.update({ where: { id: exam.id }, data: { answers, exerciseIds: [...served, ex.id] } });
  return { done: false as const, exercise: toPublic(ex, courseId, accentFor(courseId, user.accent)), index: answers.length + 1, level: step.level, perLevel: PLACEMENT_PER_LEVEL, pass: PLACEMENT_PASS };
}

async function placementFinishEarly(examId: string, userId: string, courseId: string, answers: PlacementAnswer[], level: CefrLevel) {
  await db.$transaction([
    db.examAttempt.update({ where: { id: examId }, data: { answers, finishedAt: new Date(), levelAfter: level } }),
    db.enrollment.update({ where: { userId_courseId: { userId, courseId } }, data: { estimatedLevel: level, placementDone: true } }),
  ]);
  return { done: true as const, level, ...tally(answers) };
}

const tally = (answers: PlacementAnswer[]) => ({ answered: answers.length, correct: answers.filter((a) => a.correct).length });
