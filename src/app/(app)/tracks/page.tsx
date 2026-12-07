import type { Metadata } from "next";
import Link from "next/link";
import { PROFESSIONS, isProfession } from "@/lib/professions";
import { content, courseLessons } from "@/server/content";
import { completedLessonIds } from "@/server/services/lesson";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Trilhas profissionais" };

export default async function TracksPage() {
  const v = await getViewer();
  const done = await completedLessonIds(v.user.id, v.courseId);
  const available = content.courses[v.courseId]?.tracks ?? {};
  const tracks = Object.keys(PROFESSIONS).filter((t) => isProfession(t) && available[t]) as (keyof typeof PROFESSIONS)[];
  return (
    <div className="mx-auto grid max-w-6xl gap-10 md:gap-14">
      <header className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Trilhas profissionais</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-6xl">O {v.course.name.toLowerCase()} da sua área</h1>
        <p className="mt-4 text-lg text-muted md:text-xl">Palavras técnicas, frases do dia a dia de trabalho e situações reais. Escolha a sua profissão.</p>
      </header>
      {tracks.length === 0 && <p className="text-muted">Ainda não há trilhas para este idioma.</p>}
      <ul className="grid gap-5 sm:grid-cols-2 md:gap-6 xl:grid-cols-3">
        {tracks.map((t, i) => {
          const p = PROFESSIONS[t];
          const lessons = courseLessons(v.courseId, t);
          const n = lessons.filter((l) => done.has(l.id)).length;
          const pct = lessons.length ? Math.round((n / lessons.length) * 100) : 0;
          const units = available[t]?.length ?? 0;
          return (
            <li key={t} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
              <Link
                href={`/tracks/${t}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-border bg-surface p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[oklch(0.65_0.16_var(--hue)/0.5)] md:p-8"
                style={{ ["--hue" as string]: p.hue }}
              >
                <span aria-hidden className="absolute -right-12 -top-12 size-44 rounded-full bg-[oklch(0.75_0.15_var(--hue)/0.16)] blur-2xl transition-transform duration-700 group-hover:scale-150" />
                <span aria-hidden className="relative grid size-16 place-items-center rounded-2xl bg-[oklch(0.75_0.15_var(--hue)/0.18)] text-4xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  {p.emoji}
                </span>
                <h2 className="relative mt-6 text-2xl font-bold">{p.name}</h2>
                <p className="relative mt-2 flex-1 text-muted">{p.blurb}</p>
                <div className="relative mt-8 flex items-center justify-between text-sm font-semibold text-muted">
                  <span>
                    {units} unidade{units === 1 ? "" : "s"} · {lessons.length} lições
                  </span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-[oklch(0.65_0.17_var(--hue))]" style={{ width: `${pct}%` }} />
                </div>
                <span className="sr-only">
                  {n} de {lessons.length} lições concluídas
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
