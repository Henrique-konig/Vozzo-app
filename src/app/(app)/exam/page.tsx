import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/server/db";
import { DEFAULT_COURSE } from "@/server/content";
import { currentWeek, examHistory } from "@/server/services/exam";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Prova semanal" };

export default async function ExamPage() {
  const v = await getViewer();
  const week = await currentWeek(v.user.id);
  const [thisWeek, history] = await Promise.all([
    db.examAttempt.findUnique({ where: { userId_courseId_isoWeek: { userId: v.user.id, courseId: DEFAULT_COURSE, isoWeek: week } } }),
    examHistory(v.user.id, DEFAULT_COURSE),
  ]);
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <h1 className="text-3xl font-bold">Prova semanal</h1>
      <Card className="grid gap-3">
        <CalendarCheck className="size-10 text-brand" />
        <p className="text-sm font-semibold text-muted">Semana {week}</p>
        {thisWeek?.finishedAt ? (
          <>
            <p className="text-xl font-bold">Prova desta semana feita: {Math.round((thisWeek.score ?? 0) * 100)}%</p>
            <Link href={`/exam/${thisWeek.id}`} className={buttonVariants({ variant: "outline" })}>Ver resultado</Link>
          </>
        ) : (
          <>
            <p className="text-xl font-bold">~24 questões · 20 minutos · sem dicas</p>
            <p className="text-muted">Cobre o que você estudou na semana, revisão e um pouco do nível acima — para saber quando subir. Sem punição se não fizer.</p>
            <Link href="/exam-take" className={buttonVariants({ size: "lg" })}>{thisWeek ? "Continuar prova" : "Começar prova"}</Link>
          </>
        )}
      </Card>
      {history.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Histórico</h2>
          <ul className="grid gap-2">
            {history.map((e) => (
              <li key={e.id}>
                <Link href={`/exam/${e.id}`} className="flex justify-between rounded-xl border border-border bg-surface p-4 hover:bg-surface-2">
                  <span>{e.isoWeek}</span>
                  <span className="font-semibold">{Math.round((e.score ?? 0) * 100)}% · {e.levelAfter}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
