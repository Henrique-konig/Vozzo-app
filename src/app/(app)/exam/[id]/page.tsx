import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { PlayFx } from "@/components/feedback-prefs";
import { SKILL_PT, SkillRadar } from "@/components/gamification/radar";
import { LEVEL_NAMES } from "@/lib/levels";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/server/db";
import { getViewer } from "@/server/services/user";
import { ShareButton } from "./share-button";

export const metadata: Metadata = { title: "Resultado da prova" };

export default async function ExamResult({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ fim?: string }> }) {
  const [{ id }, { fim }] = await Promise.all([params, searchParams]);
  const v = await getViewer();
  const exam = await db.examAttempt.findUnique({ where: { id } });
  if (!exam || exam.userId !== v.user.id || !exam.finishedAt) notFound();
  const prev = await db.examAttempt.findFirst({
    where: { userId: v.user.id, courseId: exam.courseId, kind: "weekly", finishedAt: { lt: exam.finishedAt } },
    orderBy: { finishedAt: "desc" },
  });
  const score = Math.round((exam.score ?? 0) * 100);
  const delta = prev ? score - Math.round((prev.score ?? 0) * 100) : null;
  const up = exam.levelAfter !== exam.levelBefore;
  const levels = Object.keys(LEVEL_NAMES);
  const rose = levels.indexOf(exam.levelAfter ?? "A1") > levels.indexOf(exam.levelBefore);
  const skills = Object.entries((exam.skillScores ?? {}) as Record<string, number>).sort((a, b) => a[1] - b[1]);
  const weakest = skills.length > 1 && skills[0][1] < 0.8 ? skills[0] : null;

  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10 text-center">
      {fim && <PlayFx name={rose ? "levelUp" : "finish"} />}
      <p className="text-sm font-semibold text-muted">Semana {exam.isoWeek}</p>
      <h1 className="font-display text-7xl font-extrabold">{score}%</h1>
      {delta !== null && (
        <p className={`inline-flex items-center justify-center gap-1 font-semibold ${delta > 0 ? "text-success" : delta < 0 ? "text-danger" : "text-muted"}`}>
          {delta > 0 ? <ArrowUp className="size-4" /> : delta < 0 ? <ArrowDown className="size-4" /> : <Minus className="size-4" />}
          {Math.abs(delta)} pontos vs. semana anterior
        </p>
      )}
      <Card>
        <p className="text-sm text-muted">Nível CEFR estimado</p>
        <p className="font-display text-4xl font-extrabold text-brand">{exam.levelAfter}</p>
        <p className="text-sm font-semibold text-muted">{LEVEL_NAMES[exam.levelAfter ?? "A1"]}</p>
        {up && <p className="mt-1 font-semibold">{exam.levelBefore} → {exam.levelAfter}</p>}
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">Por habilidade</h2>
        <SkillRadar scores={(exam.skillScores ?? {}) as Record<string, number>} previous={prev?.skillScores as Record<string, number> | null} />
        {weakest && (
          <p className="mt-3 rounded-2xl bg-brand-soft px-4 py-3 text-sm">
            Ponto para treinar esta semana: <b>{SKILL_PT[weakest[0]] ?? weakest[0]}</b> ({Math.round(weakest[1] * 100)}%).
          </p>
        )}
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <ShareButton url={`/api/og/exam/${exam.id}`} />
        <Link href="/learn" className={buttonVariants({ variant: "outline", size: "lg" })}>Voltar à trilha</Link>
      </div>
    </div>
  );
}
