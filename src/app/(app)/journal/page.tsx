import type { Metadata } from "next";
import { CheckCircle2, Feather, Flame, NotebookPen } from "lucide-react";
import { FixList, InlineDiff } from "@/components/journal/inline-diff";
import { Card } from "@/components/ui/card";
import { Md } from "@/lib/md";
import { cn } from "@/lib/utils";
import { commonErrorsFor } from "@/server/content";
import { addDays } from "@/server/domain/dates";
import type { Correction } from "@/server/domain/journal";
import { env } from "@/server/env";
import { journalEntries, journalStats } from "@/server/services/practice";
import { getViewer } from "@/server/services/user";
import { JournalForm } from "./journal-form";

export const metadata: Metadata = { title: "Diário" };

type Feedback = { fixes?: Correction[]; brErrors?: string[] };
const longDate = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dayNum = new Intl.DateTimeFormat("pt-BR", { day: "numeric", timeZone: "UTC" });
const wk = new Intl.DateTimeFormat("pt-BR", { weekday: "narrow", timeZone: "UTC" });
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const asDate = (d: string) => new Date(`${d}T12:00:00Z`);

export default async function JournalPage() {
  const v = await getViewer();
  const [entries, stats] = await Promise.all([journalEntries(v.user.id, v.courseId), journalStats(v.user.id, v.courseId, v.today)]);
  const catalog = commonErrorsFor(v.courseId);
  const errors = new Map(catalog.map((e) => [e.key, e]));
  const written = new Set(stats.days);
  const strip = Array.from({ length: 14 }, (_, i) => addDays(v.today, i - 13));
  const seed = Number(v.today.replaceAll("-", ""));

  return (
    <div className="mx-auto grid max-w-5xl gap-8 md:gap-10">
      <header className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Diário</h1>
          <p className="max-w-prose text-muted">Escreva 2 ou 3 frases em {v.course.name.toLowerCase()} sobre o seu dia. Cada erro aparece marcado no seu próprio texto, com a explicação.</p>
        </div>
        <div className="flex gap-3">
          {[
            { icon: Flame, value: stats.streak, label: stats.streak === 1 ? "dia seguido" : "dias seguidos", tone: "text-fire" },
            { icon: NotebookPen, value: stats.entries, label: stats.entries === 1 ? "entrada" : "entradas", tone: "text-brand" },
            { icon: Feather, value: stats.words, label: "palavras", tone: "text-success" },
          ].map((s) => (
            <div key={s.label} className="min-w-24 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card">
              <p className="flex items-center gap-1.5 font-display text-2xl font-extrabold tabular-nums"><s.icon className={cn("size-5", s.tone)} />{s.value.toLocaleString("pt-BR")}</p>
              <p className="text-xs text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </header>

      <ol className="grid grid-cols-14 gap-1.5" aria-label="Últimos 14 dias">
        {strip.map((d) => (
          <li key={d} title={longDate.format(asDate(d))} className="grid justify-items-center gap-1 text-center">
            <span className="text-[10px] font-semibold uppercase text-muted">{wk.format(asDate(d))}</span>
            <span className={cn("grid aspect-square w-full max-w-10 place-items-center rounded-xl text-xs font-bold tabular-nums", written.has(d) ? "bg-gradient-to-br from-brand to-fire-2 text-white" : "bg-surface-2 text-muted", d === v.today && "ring-2 ring-brand ring-offset-2 ring-offset-bg")}>
              {written.has(d) ? <CheckCircle2 className="size-4" aria-label="escrito" /> : dayNum.format(asDate(d))}
            </span>
          </li>
        ))}
      </ol>

      <JournalForm
        checkerUrl={env.LANGUAGETOOL_URL}
        language={v.course.languageTool}
        lang={v.course.lang}
        placeholder={v.course.journalPlaceholder}
        writtenToday={stats.writtenToday}
        seed={seed}
        errors={catalog.map(({ key, title, explanation }) => ({ key, title, explanation }))}
      />

      <section aria-labelledby="hist" className="grid gap-5">
        <h2 id="hist" className="text-xl font-bold">Entradas anteriores</h2>
        {!entries.length && (
          <Card className="grid justify-items-center gap-2 py-10 text-center text-muted">
            <NotebookPen className="size-8" />
            <p>Sua primeira entrada vai aparecer aqui.</p>
          </Card>
        )}
        <ol className="grid gap-4">
          {entries.map((e) => {
            const fb = (e.feedback ?? {}) as Feedback;
            const fixes = fb.fixes ?? [];
            const clean = !fixes.length && !fb.brErrors?.length;
            return (
              <li key={e.id}>
                <Card className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{upperFirst(longDate.format(asDate(e.localDate)))}</p>
                    <span className={cn("rounded-full px-3 py-1 text-xs font-bold", clean ? "bg-success-soft text-success" : "bg-fire/15 text-fire")}>
                      {clean ? "sem erros" : `${fixes.length + (fb.brErrors?.length ?? 0)} ${fixes.length + (fb.brErrors?.length ?? 0) === 1 ? "ajuste" : "ajustes"}`}
                    </span>
                  </div>
                  {fixes.length ? <InlineDiff text={e.original} fixes={fixes} lang={v.course.lang} /> : <p className="text-lg leading-loose" lang={v.course.lang}>{e.original}</p>}
                  {(fixes.length > 0 || !!fb.brErrors?.length) && (
                    <details className="group">
                      <summary className="cursor-pointer text-sm font-semibold text-brand">Ver explicações e versão corrigida</summary>
                      <div className="mt-3 grid gap-3">
                        {fixes.length > 0 && <FixList fixes={fixes} />}
                        {fb.brErrors?.map((k) => {
                          const ce = errors.get(k);
                          return ce ? <p key={k} className="rounded-2xl bg-fire/10 p-3 text-sm">🇧🇷 <strong>{ce.title}:</strong> <Md text={ce.explanation} /></p> : null;
                        })}
                        {e.corrected && <p className="rounded-2xl bg-surface-2 p-3" lang={v.course.lang}>{e.corrected}</p>}
                      </div>
                    </details>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
