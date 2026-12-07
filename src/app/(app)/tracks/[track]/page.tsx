import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Check, Lock, Play } from "lucide-react";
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

  return (
    <div className="mx-auto grid max-w-2xl gap-8" style={{ ["--hue" as string]: p.hue }}>
      <header className="relative overflow-hidden rounded-3xl bg-[oklch(0.6_0.16_var(--hue))] p-6 text-white shadow-card">
        <span aria-hidden className="absolute -right-4 -top-8 animate-float text-[7rem] opacity-30">{p.emoji}</span>
        <Link href="/tracks" className="text-sm font-semibold opacity-80 hover:opacity-100">← Trilhas</Link>
        <h1 className="mt-2 text-3xl font-bold">{p.name}</h1>
        <p className="opacity-90">{p.blurb} · em {v.course.name.toLowerCase()}</p>
      </header>
      {unitIds.map((unitId) => {
        const unit = content.units[unitId];
        return (
          <section key={unitId} aria-labelledby={`${unitId}-title`} className="grid gap-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Nível sugerido {unit.level}</p>
                <h2 id={`${unitId}-title`} className="text-xl font-bold">{unit.title}</h2>
                <p className="text-sm text-muted">{unit.goal}</p>
              </div>
              <Link href={`/unit/${unitId}`} className={buttonVariants({ variant: "outline", size: "sm" })} aria-label={`Guia da unidade ${unit.title}`}>
                <BookOpen className="size-4" /> Vocabulário
              </Link>
            </div>
            <ol className="grid gap-3">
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
                        "flex items-center gap-4 rounded-2xl border-2 p-4 font-semibold transition-all hover:translate-x-1",
                        locked ? "pointer-events-none border-border text-muted" : "border-[oklch(0.65_0.16_var(--hue)/0.5)] bg-surface",
                        isCurrent && "shadow-[0_0_0_4px_oklch(0.65_0.16_var(--hue)/0.25)]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-xl font-display text-lg",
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
