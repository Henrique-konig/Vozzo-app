import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { SkillRadar } from "@/components/gamification/radar";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/server/db";
import { getViewer } from "@/server/services/user";
import { ShareButton } from "./share-button";

export const metadata: Metadata = { title: "Resultado da prova" };

export default async function ExamResult({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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

  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10 text-center">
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
        {up && <p className="mt-1 font-semibold">{exam.levelBefore} → {exam.levelAfter}</p>}
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">Por habilidade</h2>
        <SkillRadar scores={(exam.skillScores ?? {}) as Record<string, number>} previous={prev?.skillScores as Record<string, number> | null} />
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <ShareButton url={`/api/og/exam/${exam.id}`} />
        <Link href="/learn" className={buttonVariants({ variant: "outline", size: "lg" })}>Voltar à trilha</Link>
      </div>
    </div>
  );
}
