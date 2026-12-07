import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Md } from "@/lib/md";
import { commonErrorsFor } from "@/server/content";
import type { Correction } from "@/server/domain/journal";
import { journalEntries } from "@/server/services/practice";
import { env } from "@/server/env";
import { getViewer } from "@/server/services/user";
import { JournalForm } from "./journal-form";

export const metadata: Metadata = { title: "Diário" };

type Feedback = { fixes?: Correction[]; brErrors?: string[] };

export default async function JournalPage() {
  const v = await getViewer();
  const entries = await journalEntries(v.user.id, v.courseId);
  const errors = new Map(commonErrorsFor(v.courseId).map((e) => [e.key, e]));
  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Diário</h1>
        <p className="text-muted">Escreva 2–3 frases em {v.course.name.toLowerCase()} sobre o seu dia. Corrigimos e explicamos cada ajuste. A primeira entrada do dia vale XP e conta para a sequência.</p>
      </header>
      <JournalForm checkerUrl={env.LANGUAGETOOL_URL} language={v.course.languageTool} lang={v.course.lang} placeholder={v.course.journalPlaceholder} />
      <section aria-labelledby="hist" className="grid gap-4">
        <h2 id="hist" className="text-xl font-bold">Entradas anteriores</h2>
        {!entries.length && <p className="text-muted">Nenhuma entrada ainda.</p>}
        {entries.map((e) => {
          const fb = (e.feedback ?? {}) as Feedback;
          return (
            <Card key={e.id} className="grid gap-2">
              <p className="text-sm font-semibold text-muted">{e.localDate}</p>
              <p>{e.corrected ?? e.original}</p>
              {!!fb.fixes?.length && <p className="text-sm text-muted">{fb.fixes.length} {fb.fixes.length === 1 ? "correção" : "correções"}</p>}
              {fb.brErrors?.map((k) => {
                const ce = errors.get(k);
                return ce ? (
                  <p key={k} className="rounded-lg bg-fire/10 p-2 text-sm">
                    <strong>{ce.title}:</strong> <Md text={ce.explanation} />
                  </p>
                ) : null;
              })}
            </Card>
          );
        })}
      </section>
    </div>
  );
}
