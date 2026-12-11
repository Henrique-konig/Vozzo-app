import "server-only";
import { courseInfo } from "@/lib/courses";
import { db } from "../db";
import { getExercise } from "../content";
import { toPublic } from "../content/public";
import type { Exercise } from "../content/types";
import { pickedOption, type Answer } from "../domain/answer-check";
import { LessonError } from "./lesson";

export const REPORT_KINDS = { audio: "Áudio ruim ou errado", answer: "Minha resposta estava certa", other: "Outro problema" } as const;
export type ReportKind = keyof typeof REPORT_KINDS;

/** "Reportar problema": one open report per user and exercise (sending again updates it). */
export async function reportExercise(userId: string, input: { exerciseId: string; kind: ReportKind; note?: string; answer?: Answer }) {
  if (!getExercise(input.exerciseId)) throw new LessonError("Exercício não encontrado");
  const data = { kind: input.kind, note: input.note || null, answer: input.answer ?? undefined, status: "open", createdAt: new Date() };
  await db.exerciseReport.upsert({
    where: { userId_exerciseId: { userId, exerciseId: input.exerciseId } },
    create: { userId, exerciseId: input.exerciseId, ...data },
    update: data,
  });
}

/** What the course accepts, to compare with what people say was right. */
function official(ex: Exercise): string[] {
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
    case "LISTEN_SELECT":
      return [ex.options[ex.solution.index]];
    case "MATCH_PAIRS":
      return ex.pairs.map(([a, b]) => `${a} = ${b}`);
    default:
      return ex.solution.accepted;
  }
}

/** The user's answer as text (the option they picked, not its shuffled position). */
function answerText(ex: Exercise | undefined, a: Answer | null): string | null {
  if (!a) return null;
  if (a.index !== undefined) return (ex && pickedOption(ex, a.index)) ?? `opção ${a.index + 1}`;
  return a.text ?? a.tokens?.join(" ") ?? a.pairs?.map((p) => p.join(" = ")).join(", ") ?? null;
}

/** Open reports grouped by exercise, most reported first (admin). */
export async function openExerciseReports() {
  const rows = await db.exerciseReport.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, take: 500 });
  const byExercise = new Map<string, typeof rows>();
  for (const r of rows) byExercise.set(r.exerciseId, [...(byExercise.get(r.exerciseId) ?? []), r]);
  return [...byExercise]
    .map(([exerciseId, reports]) => {
      const ex = getExercise(exerciseId);
      const courseId = exerciseId.split(".")[0];
      const pub = ex && Object.keys(courseInfo(courseId).accents).map((accent) => ({ accent, url: toPublic(ex, courseId, accent).audioUrl }));
      return {
        exerciseId,
        type: ex?.type,
        prompt: ex && ("text" in ex.prompt ? ex.prompt.text : ex.prompt.audioText),
        official: ex ? official(ex) : [],
        audio: (pub ?? []).filter((a) => a.url),
        reports: reports.map((r) => ({ id: r.id, kind: r.kind as ReportKind, note: r.note, answer: answerText(ex, r.answer as Answer | null), at: r.createdAt })),
      };
    })
    .sort((a, b) => b.reports.length - a.reports.length);
}

export async function resolveExerciseReports(exerciseId: string) {
  await db.exerciseReport.updateMany({ where: { exerciseId, status: "open" }, data: { status: "done" } });
}

/** Exercises people miss most in the last 30 days (answers are pruned after that). Needs a few answers to mean anything. */
export async function hardestExercises(minAnswers = 8, take = 40) {
  const rows = await db.$queryRaw<{ exerciseId: string; n: bigint; wrong: bigint; almost: bigint; users: bigint }[]>`
    SELECT e."exerciseId", count(*) AS n,
      count(*) FILTER (WHERE e.result = 'wrong') AS wrong,
      count(*) FILTER (WHERE e.result = 'almost') AS almost,
      count(DISTINCT a."userId") AS users
    FROM "ExerciseAnswer" e JOIN "LessonAttempt" a ON a.id = e."attemptId"
    WHERE NOT e.suspicious
    GROUP BY 1 HAVING count(*) >= ${minAnswers} AND count(*) FILTER (WHERE e.result <> 'correct') > 0
    ORDER BY count(*) FILTER (WHERE e.result = 'wrong')::float / count(*) DESC, count(*) DESC
    LIMIT ${take}`;
  const ids = rows.map((r) => r.exerciseId);
  const wrongs = ids.length
    ? await db.$queryRaw<{ exerciseId: string; answer: Answer | null; n: bigint }[]>`
        SELECT "exerciseId", answer::jsonb AS answer, count(*) AS n FROM "ExerciseAnswer"
        WHERE "exerciseId" = ANY(${ids}) AND result = 'wrong' AND NOT suspicious GROUP BY 1, 2`
    : [];
  return rows.map((r) => {
    const ex = getExercise(r.exerciseId);
    const n = Number(r.n);
    const tally = new Map<string, number>();
    for (const w of wrongs) {
      if (w.exerciseId !== r.exerciseId) continue;
      const t = answerText(ex, w.answer);
      if (t) tally.set(t, (tally.get(t) ?? 0) + Number(w.n));
    }
    return {
      exerciseId: r.exerciseId,
      type: ex?.type,
      prompt: ex && ("text" in ex.prompt ? ex.prompt.text : ex.prompt.audioText),
      official: ex ? official(ex) : [],
      n,
      users: Number(r.users),
      wrongPct: Math.round((Number(r.wrong) / n) * 100),
      almostPct: Math.round((Number(r.almost) / n) * 100),
      topWrong: [...tally].sort((a, b) => b[1] - a[1]).slice(0, 3),
    };
  });
}
