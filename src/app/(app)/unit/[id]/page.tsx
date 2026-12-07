import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioButton } from "@/components/lesson/audio-button";
import { Card } from "@/components/ui/card";
import { Md } from "@/lib/md";
import { getUnit, hasAudio, content } from "@/server/content";
import { audioUrl } from "@/server/content/public";
import { getViewer } from "@/server/services/user";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const u = getUnit((await params).id);
  return { title: u ? `Guia: ${u.title}` : "Unidade" };
}

export default async function UnitGuide({ params }: { params: Promise<{ id: string }> }) {
  const unit = getUnit((await params).id);
  if (!unit) notFound();
  const v = await getViewer();
  const a = (hash: string) => (hasAudio(v.courseId, v.accent, hash) ? audioUrl(v.courseId, v.accent, hash) : undefined);

  return (
    <article className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <Link href="/learn" className="text-sm font-semibold text-brand">← Trilha</Link>
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-lang-en">{unit.level} · Unidade {unit.number}</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{unit.title}</h1>
        <p className="text-muted">{unit.goal}</p>
      </header>

      {unit.grammar.map((g) => (
        <Card key={g.key}>
          <h2 className="text-lg font-bold">Gramática</h2>
          <p className="mt-1"><Md text={g.note} /></p>
          {g.contrast && (
            <div className="mt-3 rounded-xl bg-fire/10 p-3">
              <p className="text-sm font-bold">🇧🇷 Como isso difere do português</p>
              <p className="text-sm"><Md text={g.contrast} /></p>
            </div>
          )}
        </Card>
      ))}

      <Card>
        <h2 className="mb-3 text-lg font-bold">Vocabulário</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {unit.itemIds.map((id) => {
            const it = content.items[id];
            return (
              <li key={id} className="flex items-center gap-3 rounded-lg bg-surface-2 p-2">
                <AudioButton url={a(it.audio)} text={it.term} accent={v.accent} />
                <span>
                  <span className="font-semibold" lang={v.course.lang}>{it.term}</span> <span className="text-muted">— {it.translation}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      {unit.story && (
        <Card>
          <h2 className="mb-3 text-lg font-bold">Mini-história: {unit.story.title}</h2>
          <ol className="grid gap-3">
            {unit.story.lines.map((l, i) => (
              <li key={i} className="flex items-start gap-3">
                <AudioButton url={a(l.audio)} text={l.text} accent={v.accent} />
                <div>
                  <p lang={v.course.lang}><span className="font-bold">{l.speaker}:</span> {l.text}</p>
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
