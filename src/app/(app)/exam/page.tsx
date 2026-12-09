import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowDown, CalendarCheck, Clock, ListChecks, Lock, TrendingUp } from "lucide-react";
import { Ring } from "@/components/ui/ring";
import { EXAM_MINUTES } from "@/lib/exam";
import { LEVEL_NAMES } from "@/lib/levels";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { localDate } from "@/server/domain/dates";
import { ABOVE_SHARE, EXAM_SIZE, LEVEL_UP } from "@/server/domain/exam";
import { CEFR } from "@/server/content/schema";
import { currentWeek, examHistory } from "@/server/services/exam";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Prova semanal" };

const pct = (x: number | null | undefined) => Math.round((x ?? 0) * 100);
/** "2026-W50" → "Semana 50" */
const weekLabel = (w: string) => `Semana ${Number(w.split("-W")[1])}`;

export default async function ExamPage() {
  const v = await getViewer();
  const week = await currentWeek(v.user.id);
  const [thisWeek, history] = await Promise.all([
    db.examAttempt.findUnique({ where: { userId_courseId_isoWeek: { userId: v.user.id, courseId: v.courseId, isoWeek: week } } }),
    examHistory(v.user.id, v.courseId),
  ]);
  const level = v.enrollment?.estimatedLevel ?? "A1";
  const up = CEFR[CEFR.indexOf(level) + 1];
  const dow = new Date(`${localDate(new Date(), v.user.timezone)}T00:00:00Z`).getUTCDay() || 7;
  const daysLeft = 7 - dow; // ISO week ends on Sunday
  const ends = daysLeft === 0 ? "termina hoje" : daysLeft === 1 ? "termina amanhã" : `termina em ${daysLeft} dias`;
  const opens = daysLeft === 0 ? "amanhã" : `em ${daysLeft + 1} dias, na segunda`;
  const answered = ((thisWeek?.answers ?? []) as unknown[]).length;
  const chart = [...history].reverse().slice(-8);
  const best = history.reduce((m, e) => Math.max(m, pct(e.score)), 0);

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Prova semanal</h1>
        <p className="mt-1 text-muted">Uma vez por semana, sem dicas e sem punição. É assim que o Vozzo sabe quando você pode subir de nível.</p>
      </header>

      {thisWeek?.finishedAt ? (
        <section className="grid gap-5 rounded-[2rem] border border-border bg-surface p-7 shadow-card md:grid-cols-[auto_1fr] md:items-center md:p-9">
          <Ring value={pct(thisWeek.score)} size={112} stroke={10} className="justify-self-center">
            <span className="font-display text-2xl font-extrabold tabular-nums">{pct(thisWeek.score)}%</span>
          </Ring>
          <div className="grid gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">{weekLabel(week)} · feita</p>
            <h2 className="text-2xl font-bold">
              {thisWeek.levelAfter !== thisWeek.levelBefore
                ? `Você foi de ${thisWeek.levelBefore} para ${thisWeek.levelAfter}`
                : `Nível ${thisWeek.levelAfter} mantido`}
            </h2>
            <p className="text-muted">A próxima prova abre {opens}.</p>
            <Link href={`/exam/${thisWeek.id}`} className="mt-1 inline-flex w-fit items-center gap-1 font-semibold text-brand hover:underline">
              Ver resultado <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      ) : (
        <section className="relative grid gap-5 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-7 text-white shadow-card md:p-9">
          <span aria-hidden className="absolute -right-10 -top-10 size-44 rounded-full bg-white/15" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-widest opacity-80">
              {weekLabel(week)} · {ends}
            </p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">{thisWeek ? "Prova em andamento" : "Sua prova da semana está pronta"}</h2>
            {thisWeek && (
              <p className="mt-2 opacity-90">
                Você já respondeu {answered} de {(thisWeek.exerciseIds as string[]).length}. O relógio conta desde que você começou, então termine logo.
              </p>
            )}
          </div>
          <ul className="relative flex flex-wrap gap-2 text-sm font-semibold">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5">
              <ListChecks className="size-4" aria-hidden /> ~{EXAM_SIZE} questões
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5">
              <Clock className="size-4" aria-hidden /> {EXAM_MINUTES} minutos
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5">
              <Lock className="size-4" aria-hidden /> sem dicas
            </li>
          </ul>
          <Link
            href="/exam-take"
            className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 font-display font-extrabold text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform hover:translate-x-1"
          >
            {thisWeek ? "Continuar prova" : "Começar prova"} <ArrowRight className="size-5" aria-hidden />
          </Link>
        </section>
      )}

      <section className="grid gap-4 rounded-3xl border border-border bg-surface p-6 shadow-card md:grid-cols-2 md:p-8">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-lg font-extrabold text-brand-fg">{level}</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Seu nível</p>
            <p className="font-bold">{LEVEL_NAMES[level]}</p>
            {up && (
              <p className="mt-2 text-sm text-muted">
                Para subir para <b className="text-fg">{up}</b>: acerte {pct(LEVEL_UP.atLevel)}% das questões do seu nível e {pct(LEVEL_UP.above)}% das de {up}. Sobe no máximo um nível por semana.
              </p>
            )}
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
            <CalendarCheck className="size-6" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">O que cai</p>
            <p className="mt-1 text-sm text-muted">
              O que você estudou nesta semana, revisão do seu nível e cerca de {pct(ABOVE_SHARE)}% de questões {up ? `de ${up}` : "mais difíceis"}. Vale XP extra conforme a nota.
            </p>
          </div>
        </div>
      </section>

      {history.length > 0 && (
        <section aria-labelledby="hist" className="grid gap-4">
          <div className="flex items-end justify-between gap-3">
            <h2 id="hist" className="text-xl font-bold">Histórico</h2>
            <p className="inline-flex items-center gap-1 text-sm font-semibold text-muted">
              <TrendingUp className="size-4" aria-hidden /> Melhor nota: {best}%
            </p>
          </div>
          {chart.length > 1 && (
            <ol className="grid h-40 items-end gap-2 rounded-3xl border border-border bg-surface p-4 shadow-card" style={{ gridTemplateColumns: `repeat(${chart.length}, minmax(0, 1fr))` }} aria-label="Notas das últimas provas">
              {chart.map((e, i) => (
                <li key={e.id} className="grid h-full grid-rows-[auto_1fr_auto] justify-items-center gap-1 text-center">
                  <span className="text-xs font-bold tabular-nums">{pct(e.score)}</span>
                  <span className="flex w-full max-w-10 items-end">
                    <span className={cn("block w-full rounded-t-lg", i === chart.length - 1 ? "bg-gradient-to-t from-brand to-fire-2" : "bg-brand/35")} style={{ height: `${Math.max(4, pct(e.score))}%` }} />
                  </span>
                  <span className="text-[10px] text-muted">S{Number(e.isoWeek.split("-W")[1])}</span>
                </li>
              ))}
            </ol>
          )}
          <ul className="grid gap-2">
            {history.map((e) => {
              const moved = e.levelAfter !== e.levelBefore;
              const wentUp = moved && CEFR.indexOf(e.levelAfter ?? e.levelBefore) > CEFR.indexOf(e.levelBefore);
              return (
                <li key={e.id}>
                  <Link href={`/exam/${e.id}`} className="lift flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card hover:bg-surface-2">
                    <Ring value={pct(e.score)} size={44} stroke={5}>
                      <span className="text-[11px] font-bold tabular-nums">{pct(e.score)}</span>
                    </Ring>
                    <span className="flex-1">
                      <span className="block font-semibold">{weekLabel(e.isoWeek)}</span>
                      <span className="block text-sm text-muted">{e.isoWeek.slice(0, 4)}</span>
                    </span>
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", moved ? (wentUp ? "bg-success-soft text-success" : "bg-danger-soft text-danger") : "bg-surface-2 text-muted")}>
                      {moved && (wentUp ? <ArrowUp className="size-3.5" aria-label="subiu" /> : <ArrowDown className="size-3.5" aria-label="desceu" />)}
                      {moved ? `${e.levelBefore} → ${e.levelAfter}` : e.levelAfter}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
