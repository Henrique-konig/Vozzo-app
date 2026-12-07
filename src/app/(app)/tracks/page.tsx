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
    <div className="mx-auto grid max-w-3xl gap-6">
      <header>
        <h1 className="text-3xl font-bold">Trilhas profissionais</h1>
        <p className="text-muted">
          O {v.course.name.toLowerCase()} da sua área: palavras técnicas, frases do dia a dia de trabalho e situações reais.
        </p>
      </header>
      {tracks.length === 0 && <p className="text-muted">Ainda não há trilhas para este idioma.</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {tracks.map((t, i) => {
          const p = PROFESSIONS[t];
          const lessons = courseLessons(v.courseId, t);
          const n = lessons.filter((l) => done.has(l.id)).length;
          const pct = lessons.length ? Math.round((n / lessons.length) * 100) : 0;
          return (
            <li key={t} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
              <Link
                href={`/tracks/${t}`}
                className="group relative grid gap-2 overflow-hidden rounded-3xl border-2 border-border bg-surface p-5 shadow-card transition-transform hover:-translate-y-1"
                style={{ ["--hue" as string]: p.hue }}
              >
                <span aria-hidden className="absolute -right-6 -top-6 size-28 rounded-full bg-[oklch(0.75_0.15_var(--hue)/0.25)] transition-transform duration-500 group-hover:scale-150" />
                <span aria-hidden className="relative text-4xl">{p.emoji}</span>
                <h2 className="relative text-xl font-bold">{p.name}</h2>
                <p className="relative text-sm text-muted">{p.blurb}</p>
                <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-[oklch(0.65_0.17_var(--hue))]" style={{ width: `${pct}%` }} />
                </div>
                <p className="relative text-xs font-semibold text-muted">
                  {n}/{lessons.length} lições
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
