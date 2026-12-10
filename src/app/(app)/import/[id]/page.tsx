import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mic, Volume2 } from "lucide-react";
import { SayWord } from "@/components/say-word";
import { Ring, readability } from "@/components/ui/ring";
import { courseInfo } from "@/lib/courses";
import { db } from "@/server/db";
import { normalize } from "@/server/domain/answer-check";
import type { ImportAnalysis } from "@/server/domain/import-text";
import { getViewer } from "@/server/services/user";
import { wordAudio } from "@/server/content/public";
import { DeleteImport } from "./delete-import";

export const metadata: Metadata = { title: "Texto importado" };

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });

export default async function ImportedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getViewer();
  const src = await db.importedSource.findFirst({ where: { id, userId: v.user.id } });
  if (!src) notFound();
  const a = src.sentences as Pick<ImportAnalysis, "sentences" | "topNew">;
  const course = courseInfo(src.courseId);
  const accent = course.lang === v.course.lang ? v.accent : course.defaultAccent;
  const pct = Math.round((src.knownRatio ?? 0) * 100);
  const r = readability(pct);
  const unknownAll = new Set(a.sentences.flatMap((s) => s.unknown));
  const stats = [
    { label: "frases", value: a.sentences.length },
    { label: "palavras", value: src.rawText.split(/\s+/).filter(Boolean).length },
    { label: "novas", value: unknownAll.size },
  ];

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <Link href="/import" className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> Seus textos
      </Link>

      <header className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-card md:grid-cols-[auto_1fr] md:items-center md:p-8">
        <Ring value={pct} size={120} stroke={11} className="justify-self-center">
          <span className="font-display text-3xl font-extrabold tabular-nums">{pct}%</span>
        </Ring>
        <div className="grid gap-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{src.title}</h1>
            <DeleteImport id={src.id} />
          </div>
          <p className="text-muted">
            Você já conhece <strong className="text-brand">{pct}%</strong> das palavras deste texto. <span className={`font-semibold ${r.tone}`}>{r.label}.</span>
          </p>
          <p className="text-sm text-muted">
            <span aria-hidden>{course.flag}</span> {course.name} · {fmt.format(src.createdAt)}
          </p>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-surface-2 px-3 py-2 text-center">
                <dt className="text-xs text-muted">{s.label}</dt>
                <dd className="font-display text-xl font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {!!a.topNew.length && (
        <section aria-labelledby="top-new" className="grid gap-3">
          <div>
            <h2 id="top-new" className="text-xl font-bold">Palavras novas mais frequentes</h2>
            <p className="text-sm text-muted">Toque para ouvir. Aprender estas primeiro rende mais.</p>
          </div>
          <ul className="flex flex-wrap gap-2" lang={course.lang}>
            {a.topNew.map((w) => (
              <li key={w.word}>
                <SayWord word={w.word} url={wordAudio(course.id, accent, w.word)} accent={accent} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-semibold">
                  {w.word} <span className="text-muted">×{w.count}</span>
                </SayWord>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="read" className="grid gap-3">
        <div>
          <h2 id="read" className="text-xl font-bold">Leitura</h2>
          <p className="text-sm text-muted">
            Palavras <mark className="rounded bg-brand-soft px-1 text-inherit">destacadas</mark> ainda não apareceram nas suas lições. Ouça cada frase e depois pratique a pronúncia.
          </p>
        </div>
        <ol className="grid gap-2" lang={course.lang}>
          {a.sentences.map((s, k) => {
            const unknown = new Set(s.unknown);
            return (
              <li key={k} className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-3 md:p-4">
                <span className="mt-0.5 w-6 shrink-0 text-right text-xs font-bold text-muted tabular-nums" aria-hidden>
                  {k + 1}
                </span>
                <p className="flex-1 leading-relaxed">
                  {s.text.split(/(\s+)/).map((tok, j) =>
                    normalize(tok, course.lang)
                      .split(" ")
                      .some((w) => unknown.has(w)) ? (
                      <mark key={j} className="rounded bg-brand-soft px-0.5 text-inherit">
                        {tok}
                      </mark>
                    ) : (
                      tok
                    ),
                  )}
                </p>
                <div className="flex shrink-0 gap-1">
                  <SayWord word={s.text} accent={accent} label={`frase ${k + 1}`} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-brand">
                    <Volume2 className="size-5" aria-hidden />
                  </SayWord>
                  {s.text.length <= 300 && (
                    <Link href={`/speak?text=${encodeURIComponent(s.text)}`} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-brand" aria-label="Praticar pronúncia desta frase">
                      <Mic className="size-5" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
