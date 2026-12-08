import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PROFESSIONS, isProfession, type Profession } from "@/lib/professions";
import { content, courseLessons } from "@/server/content";
import { completedLessonIds } from "@/server/services/lesson";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Trilhas profissionais" };

export default async function TracksPage() {
  const v = await getViewer();
  const done = await completedLessonIds(v.user.id, v.courseId);
  const available = content.courses[v.courseId]?.tracks ?? {};
  const tracks = (Object.keys(PROFESSIONS).filter((t) => isProfession(t) && available[t]) as Profession[]).map((t) => {
    const lessons = courseLessons(v.courseId, t);
    const n = lessons.filter((l) => done.has(l.id)).length;
    const units = available[t] ?? [];
    return {
      t,
      p: PROFESSIONS[t],
      total: lessons.length,
      n,
      pct: lessons.length ? Math.round((n / lessons.length) * 100) : 0,
      units: units.length,
      words: units.reduce((s, u) => s + content.units[u].itemIds.length, 0),
      next: lessons.find((l) => !done.has(l.id)),
    };
  });
  const started = tracks.filter((x) => x.n > 0 && x.next);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 md:gap-14">
      <header className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Trilhas profissionais</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-6xl">O {v.course.name.toLowerCase()} da sua área</h1>
        <p className="mt-4 text-lg text-muted md:text-xl">Palavras técnicas, frases do dia a dia de trabalho e situações reais. Escolha a sua profissão; dá para fazer mais de uma.</p>
      </header>

      {started.length > 0 && (
        <section aria-labelledby="going" className="grid gap-4">
          <h2 id="going" className="text-xl font-bold">Continue de onde parou</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {started.map(({ t, p, n, total, pct, next }) => (
              <li key={t}>
                <Link
                  href={`/lesson/${next!.id}`}
                  className="group flex items-center gap-4 rounded-3xl border border-[oklch(0.65_0.16_var(--hue)/0.5)] bg-surface p-4 shadow-card transition-transform hover:-translate-y-0.5 md:p-5"
                  style={{ ["--hue" as string]: p.hue }}
                  aria-label={`Continuar ${p.name}: ${next!.title}`}
                >
                  <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[oklch(0.75_0.15_var(--hue)/0.18)] text-3xl">
                    {p.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold uppercase tracking-wider text-muted">
                      {p.name} · {n}/{total}
                    </span>
                    <span className="block truncate font-bold">{next!.title}</span>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-[oklch(0.65_0.17_var(--hue))]" style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="all" className="grid gap-4">
        {started.length > 0 && (
          <h2 id="all" className="text-xl font-bold">
            Todas as profissões
          </h2>
        )}
        {tracks.length === 0 && <p className="text-muted">Ainda não há trilhas para este idioma.</p>}
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 md:gap-6 xl:grid-cols-3">
          {tracks.map(({ t, p, total, n, pct, units, words }, i) => (
            <li key={t} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
              <Link
                href={`/tracks/${t}`}
                className="group relative grid h-full grid-cols-[auto_1fr] content-start gap-x-4 overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[oklch(0.65_0.16_var(--hue)/0.5)] sm:grid-cols-1 sm:rounded-[2rem] sm:p-7 md:p-8"
                style={{ ["--hue" as string]: p.hue }}
              >
                <span aria-hidden className="absolute -right-12 -top-12 hidden size-44 rounded-full bg-[oklch(0.75_0.15_var(--hue)/0.16)] blur-2xl transition-transform duration-700 group-hover:scale-150 sm:block" />
                <span aria-hidden className="relative row-span-2 grid size-12 place-items-center self-start rounded-2xl bg-[oklch(0.75_0.15_var(--hue)/0.18)] text-3xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 sm:row-span-1 sm:size-16 sm:text-4xl">
                  {p.emoji}
                </span>
                <div className="relative min-w-0 sm:mt-6">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold sm:text-2xl">{p.name}</h3>
                    {pct === 100 ? (
                      <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success">Concluída</span>
                    ) : n > 0 ? (
                      <span className="shrink-0 rounded-full bg-[oklch(0.75_0.15_var(--hue)/0.18)] px-2.5 py-1 text-xs font-bold">Em andamento</span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted sm:mt-2 sm:text-base">{p.blurb}</p>
                </div>
                <div className="relative col-start-2 mt-3 sm:col-start-1 sm:mt-8">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted sm:text-sm">
                    <span>
                      {units} unidade{units === 1 ? "" : "s"} · {total} lições · {words} termos
                    </span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2 sm:mt-3">
                    <div className="h-full rounded-full bg-[oklch(0.65_0.17_var(--hue))]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="sr-only">
                  {n} de {total} lições concluídas
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
