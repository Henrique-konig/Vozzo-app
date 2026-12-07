import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Check, Lock, Sparkles, Star } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { content } from "@/server/content";
import { lessonPath } from "@/server/services/lesson";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Aprender" };

export default async function LearnPage() {
  const v = await getViewer();
  const { done, unlocked, current: currentId } = await lessonPath(v.user.id, v.courseId);
  const course = content.courses[v.courseId];
  const goalPct = (v.todayXp / v.user.dailyXpGoal) * 100;

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/courses" className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-border bg-surface px-4 py-1.5 text-sm font-bold hover:bg-surface-2">
        <span aria-hidden className="text-lg">{v.course.flag}</span> {v.course.name} <span className="text-muted">· trocar</span>
      </Link>
      {!v.enrollment?.placementDone && done.size === 0 && (
        <Link href="/placement" className="mb-4 block rounded-2xl border-2 border-dashed border-brand/50 p-4 text-sm font-semibold text-brand hover:bg-brand-soft">
          Já sabe um pouco de {v.course.name.toLowerCase()}? Faça o teste de nivelamento e pule o que já domina →
        </Link>
      )}
      <section className="mb-8 grid gap-3 rounded-2xl bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-6 text-white shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold opacity-80">Lição diária</p>
            <h1 className="text-2xl font-bold">Revisão + conteúdo novo, feito para você</h1>
          </div>
          <Sparkles className="size-10 shrink-0 opacity-90" aria-hidden />
        </div>
        <Progress value={goalPct} className="bg-white/25" barClassName="bg-white" />
        <p className="text-sm opacity-90">
          {v.todayXp >= v.user.dailyXpGoal ? "Meta de hoje batida! 🎉" : `${v.todayXp} de ${v.user.dailyXpGoal} XP hoje`}
        </p>
        <Link href="/daily" className={cn(buttonVariants({ size: "lg" }), "bg-white text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)]")}>
          Começar lição diária
        </Link>
      </section>

      {course.unitIds.map((unitId) => {
        const unit = content.units[unitId];
        const completed = unit.lessonIds.filter((l) => done.has(l)).length;
        return (
          <section key={unitId} className="mb-10" aria-labelledby={`${unitId}-title`}>
            <header className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-lang-en">
                  {unit.level} · Unidade {unit.number}
                </p>
                <h2 id={`${unitId}-title`} className="text-xl font-bold">
                  {unit.title}
                </h2>
                <p className="text-sm text-muted">{unit.goal}</p>
              </div>
              <Link href={`/unit/${unitId}`} className={buttonVariants({ variant: "outline", size: "sm" })} aria-label={`Guia da unidade ${unit.title}`}>
                <BookOpen className="size-4" /> Guia
              </Link>
            </header>
            <ol className="relative flex flex-col items-center gap-5">
              {unit.lessonIds.map((lessonId, i) => {
                const lesson = content.lessons[lessonId];
                const isDone = done.has(lessonId);
                const isCurrent = lessonId === currentId;
                const locked = !unlocked.has(lessonId);
                const offset = [0, 60, 0, -60][i % 4];
                return (
                  <li key={lessonId} style={{ transform: `translateX(${offset}px)` }} className="flex flex-col items-center">
                    <Link
                      href={locked ? "#" : `/lesson/${lessonId}`}
                      aria-disabled={locked}
                      tabIndex={locked ? -1 : undefined}
                      aria-label={`${lesson.title}${isDone ? " (concluída)" : locked ? " (bloqueada)" : ""}`}
                      className={cn(
                        "grid size-20 place-items-center rounded-full border-b-[6px] transition-transform active:translate-y-1 active:border-b-2",
                        isDone && "border-[color-mix(in_oklch,var(--fire),black_25%)] bg-fire text-white shadow-[0_0_24px_-4px_var(--fire)]",
                        isCurrent && "animate-float border-[color-mix(in_oklch,var(--brand),black_25%)] bg-brand text-brand-fg ring-8 ring-brand-soft",
                        locked && "pointer-events-none border-border bg-surface-2 text-muted",
                        !isDone && !isCurrent && !locked && "border-[color-mix(in_oklch,var(--brand),black_25%)] bg-brand-soft text-brand",
                      )}
                    >
                      {isDone ? <Check className="size-9" strokeWidth={3} /> : locked ? <Lock className="size-7" /> : <Star className="size-9 fill-current" />}
                    </Link>
                    <span className={cn("mt-2 text-sm font-semibold", locked && "text-muted")}>{lesson.title}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-center text-xs text-muted">
              {completed}/{unit.lessonIds.length} lições
            </p>
          </section>
        );
      })}
      <p className="pb-10 text-center text-muted">Mais unidades (A2 → C2) chegando em breve.</p>
    </div>
  );
}
