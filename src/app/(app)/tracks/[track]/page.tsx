import type { Metadata } from "next";
import { CountUp } from "@/components/ui/count-up";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Check, Lock, PartyPopper, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PROFESSIONS, isProfession } from "@/lib/professions";
import { content } from "@/server/content";
import { lessonPath } from "@/server/services/lesson";
import { getViewer } from "@/server/services/user";

export async function generateMetadata({ params }: { params: Promise<{ track: string }> }): Promise<Metadata> {
  const { track } = await params;
  return { title: isProfession(track) ? PROFESSIONS[track].name : "Trilha" };
}

export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  const v = await getViewer();
  const unitIds = content.courses[v.courseId]?.tracks[track];
  if (!isProfession(track) || !unitIds) notFound();
  const p = PROFESSIONS[track];
  const { done, unlocked, current } = await lessonPath(v.user.id, v.courseId, track);
  const all = unitIds.flatMap((u) => content.units[u].lessonIds);
  const n = all.filter((l) => done.has(l)).length;
  const pct = Math.round((n / all.length) * 100);
  const words = unitIds.reduce((s, u) => s + content.units[u].itemIds.length, 0);
  const next = current && unitIds.some((u) => content.units[u].lessonIds.includes(current)) ? content.lessons[current] : null;

  return (
    <div className="mx-auto grid max-w-3xl gap-12 md:gap-16" style={{ ["--hue" as string]: p.hue }}>
      <header className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[oklch(0.62_0.16_var(--hue))] to-[oklch(0.5_0.16_calc(var(--hue)_+_30))] p-8 text-white shadow-card md:p-12">
        <span aria-hidden className="absolute -right-4 -top-6 -z-10 animate-float text-[6.5rem] opacity-20 md:-right-2 md:text-[11rem]">{p.emoji}</span>
        <Link href="/tracks" className="text-sm font-semibold opacity-80 hover:opacity-100">← Trilhas</Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-6xl">{p.name}</h1>
        <p className="mt-3 text-lg opacity-90 md:text-xl">{p.blurb} · em {v.course.name.toLowerCase()}</p>
        <div className="mt-8 grid gap-2">
          <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
            <span>
              {n} de {all.length} lições · {words} termos
            </span>
            <span className="font-display text-2xl font-extrabold tabular-nums"><CountUp value={pct} suffix="%" /></span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div className="fill-in h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {next ? (
          <Link
            href={`/lesson/${next.id}`}
            className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-white px-5 py-3 font-display font-extrabold text-[oklch(0.45_0.16_var(--hue))] shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform hover:translate-x-1"
            aria-label={`${n ? "Continuar" : "Começar"}: ${next.title}`}
          >
            <span className="truncate">
              {n ? "Continuar" : "Começar"}: {next.title}
            </span>
            <ArrowRight className="size-5 shrink-0" aria-hidden />
          </Link>
        ) : (
          n === all.length && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 font-semibold">
              <PartyPopper className="size-5" aria-hidden /> Trilha concluída! Revise o vocabulário quando quiser.
            </p>
          )
        )}
      </header>
      {unitIds.map((unitId) => {
        const unit = content.units[unitId];
        const unitDone = unit.lessonIds.filter((l) => done.has(l)).length;
        return (
          <section key={unitId} aria-labelledby={`${unitId}-title`} className="grid gap-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Nível sugerido {unit.level} · {unitDone}/{unit.lessonIds.length}
                  {unitDone === unit.lessonIds.length && <span className="ml-2 text-success">✓ concluída</span>}
                </p>
                <h2 id={`${unitId}-title`} className="mt-1 text-2xl font-bold md:text-3xl">{unit.title}</h2>
                <p className="mt-2 text-muted">{unit.goal}</p>
              </div>
              <Link href={`/unit/${unitId}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start rounded-full sm:self-auto")} aria-label={`Guia da unidade ${unit.title}`}>
                <BookOpen className="size-4" /> Vocabulário ({unit.itemIds.length})
              </Link>
            </div>
            <ol className="grid gap-3 md:gap-4">
              {unit.lessonIds.map((lessonId, i) => {
                const lesson = content.lessons[lessonId];
                const isDone = done.has(lessonId);
                const locked = !unlocked.has(lessonId);
                const isCurrent = lessonId === current;
                return (
                  <li key={lessonId}>
                    <Link
                      href={locked ? "#" : `/lesson/${lessonId}`}
                      aria-disabled={locked}
                      tabIndex={locked ? -1 : undefined}
                      aria-label={`${lesson.title}${isDone ? " (concluída)" : locked ? " (bloqueada)" : ""}`}
                      className={cn(
                        "flex items-center gap-5 rounded-3xl border p-5 text-lg font-semibold shadow-card transition-all hover:translate-x-1 md:p-6",
                        locked ? "pointer-events-none border-border text-muted" : "border-[oklch(0.65_0.16_var(--hue)/0.5)] bg-surface",
                        isCurrent && "shadow-[0_0_0_4px_oklch(0.65_0.16_var(--hue)/0.25)]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-12 shrink-0 place-items-center rounded-2xl font-display text-lg",
                          isDone ? "bg-[oklch(0.6_0.16_var(--hue))] text-white" : locked ? "bg-surface-2" : "bg-[oklch(0.65_0.16_var(--hue)/0.18)]",
                        )}
                      >
                        {isDone ? <Check className="size-6" strokeWidth={3} /> : locked ? <Lock className="size-5" /> : isCurrent ? <Play className="size-5 fill-current" /> : i + 1}
                      </span>
                      {lesson.title}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
