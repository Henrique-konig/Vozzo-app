import type { Metadata } from "next";
import { CountUp } from "@/components/ui/count-up";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Check, Lock, MessagesSquare, Play, Sparkles } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { Card } from "@/components/ui/card";
import { PROFESSIONS, isProfession } from "@/lib/professions";
import { Md } from "@/lib/md";
import { cn } from "@/lib/utils";
import { getUnit, hasAudio, content } from "@/server/content";
import { audioUrl } from "@/server/content/public";
import { lessonPath } from "@/server/services/lesson";
import { wordStates } from "@/server/services/review";
import { getViewer } from "@/server/services/user";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const u = getUnit((await params).id);
  return { title: u ? `Guia: ${u.title}` : "Unidade" };
}

export default async function UnitGuide({ params }: { params: Promise<{ id: string }> }) {
  const unit = getUnit((await params).id);
  const v = await getViewer();
  if (!unit || unit.courseId !== v.courseId) notFound();
  const [{ done, unlocked }, words] = await Promise.all([lessonPath(v.user.id, v.courseId, unit.track), wordStates(v.user.id, unit.itemIds)]);
  const a = (hash: string) => (hasAudio(v.courseId, v.accent, hash) ? audioUrl(v.courseId, v.accent, hash) : undefined);

  const lessons = unit.lessonIds.map((id) => content.lessons[id]);
  const n = lessons.filter((l) => done.has(l.id)).length;
  const pct = Math.round((n / lessons.length) * 100);
  const next = lessons.find((l) => !done.has(l.id) && unlocked.has(l.id));
  const seen = unit.itemIds.filter((id) => words.has(id)).length;
  const back = unit.track && isProfession(unit.track) ? { href: `/tracks/${unit.track}`, label: PROFESSIONS[unit.track].name } : { href: "/learn", label: "Trilha" };

  return (
    <article className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header className="rounded-3xl bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-6 text-white shadow-card md:p-10">
        <Link href={back.href} className="text-sm font-semibold opacity-80 hover:opacity-100">
          ← {back.label}
        </Link>
        <p className="mt-5 text-xs font-bold uppercase tracking-wider opacity-80">
          {unit.level} · Unidade {unit.number} · Guia
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-5xl">{unit.title}</h1>
        <p className="mt-2 opacity-90 md:text-lg">{unit.goal}</p>
        <div className="mt-6 grid gap-2">
          <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
            <span>
              {n} de {lessons.length} lições · {seen} de {unit.itemIds.length} palavras vistas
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
            className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-white px-5 py-3 font-display font-extrabold text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform hover:translate-x-1"
          >
            <span className="truncate">
              {n ? "Continuar" : "Começar"}: {next.title}
            </span>
            <ArrowRight className="size-5 shrink-0" aria-hidden />
          </Link>
        ) : n === lessons.length ? (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-bold">
            <Check className="size-4" aria-hidden /> Unidade concluída. Revise quando quiser.
          </p>
        ) : (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-bold">
            <Lock className="size-4" aria-hidden /> Termine a unidade anterior para abrir esta.
          </p>
        )}
      </header>

      <section aria-labelledby="lessons" className="grid gap-3">
        <h2 id="lessons" className="flex items-center gap-2 text-lg font-bold">
          <Play className="size-5 text-brand" aria-hidden /> Lições
        </h2>
        <ol className="grid gap-2">
          {lessons.map((l, i) => {
            const isDone = done.has(l.id);
            const open = unlocked.has(l.id);
            const body = (
              <>
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold",
                    isDone ? "bg-success text-white" : open ? "bg-brand text-white" : "bg-surface-2 text-muted",
                  )}
                  aria-hidden
                >
                  {isDone ? <Check className="size-4" /> : open ? i + 1 : <Lock className="size-4" />}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{l.title}</span>
                <span className="shrink-0 text-xs font-semibold text-muted">{isDone ? "Feita" : open ? "Aberta" : "Bloqueada"}</span>
              </>
            );
            return (
              <li key={l.id}>
                {open ? (
                  <Link href={`/lesson/${l.id}`} className="lift flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 hover:bg-surface-2">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 opacity-70">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {unit.grammar.map((g) => (
        <Card key={g.key} className="rounded-3xl p-6 md:p-8">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="size-5 text-brand" aria-hidden /> Gramática
          </h2>
          <p className="mt-2 leading-relaxed">
            <Md text={g.note} />
          </p>
          {g.contrast && (
            <div className="mt-4 rounded-2xl bg-fire/10 p-4">
              <p className="text-sm font-bold">🇧🇷 Como isso difere do português</p>
              <p className="mt-1 text-sm leading-relaxed">
                <Md text={g.contrast} />
              </p>
            </div>
          )}
        </Card>
      ))}

      <Card className="rounded-3xl p-6 md:p-8">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-brand" aria-hidden /> Vocabulário
          </h2>
          <p className="text-xs text-muted">
            <Check className="inline size-3 text-success" aria-hidden /> dominada · <span className="inline-block size-2 rounded-full bg-fire" aria-hidden /> aprendendo
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {unit.itemIds.map((id) => {
            const it = content.items[id];
            const s = words.get(id);
            return (
              <li key={id} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-2 pr-3">
                <AudioButton url={a(it.audio)} text={it.term} accent={v.accent} />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold" lang={v.course.lang}>
                    {it.term}
                  </span>{" "}
                  <span className="text-muted">— {it.translation}</span>
                </span>
                {s === "mastered" ? (
                  <Check className="size-4 shrink-0 text-success" aria-label="Dominada" />
                ) : s === "learning" ? (
                  <span className="size-2 shrink-0 rounded-full bg-fire" role="img" aria-label="Aprendendo" />
                ) : null}
              </li>
            );
          })}
        </ul>
      </Card>

      {unit.story && (
        <Card className="rounded-3xl p-6 md:p-8">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <MessagesSquare className="size-5 text-brand" aria-hidden /> Mini-história: {unit.story.title}
          </h2>
          <ol className="grid gap-3">
            {unit.story.lines.map((l, i) => (
              <li key={i} className="flex items-start gap-3">
                <AudioButton url={a(l.audio)} text={l.text} accent={v.accent} />
                <div>
                  <p lang={v.course.lang}>
                    <span className="font-bold">{l.speaker}:</span> {l.text}
                  </p>
                  <p className="text-sm text-muted">{l.translation}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </article>
  );
}
