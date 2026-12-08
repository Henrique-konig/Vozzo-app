import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, ChevronRight } from "lucide-react";
import { Ring, readability } from "@/components/ui/ring";
import { courseInfo } from "@/lib/courses";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { MAX_IMPORTS } from "@/server/services/practice";
import { getViewer } from "@/server/services/user";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Importar texto" };

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

export default async function ImportPage() {
  const v = await getViewer();
  const sources = await db.importedSource.findMany({
    where: { userId: v.user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, courseId: true, knownRatio: true, createdAt: true, rawText: true },
  });
  const full = sources.length >= MAX_IMPORTS;
  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Aprender com o que você lê</h1>
        <p className="text-muted">
          Cole uma letra de música, legenda, notícia ou e-mail em {v.course.name.toLowerCase()}. Mostramos quanto você já entende, as palavras que mais aparecem e deixamos você ouvir e falar cada frase.
        </p>
      </header>

      <section className="rounded-3xl border border-border bg-surface p-6 shadow-card md:p-8">
        {full ? (
          <p role="alert" className="font-semibold text-danger">
            Você chegou ao limite de {MAX_IMPORTS} textos. Apague um antigo para importar outro.
          </p>
        ) : (
          <ImportForm langName={v.course.name.toLowerCase()} lang={v.course.lang} />
        )}
      </section>

      <section aria-labelledby="mine" className="grid gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="mine" className="text-xl font-bold">Seus textos</h2>
          <div className="grid w-32 gap-1 text-right">
            <span className="text-xs text-muted tabular-nums">
              {sources.length} de {MAX_IMPORTS}
            </span>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <div className={cn("h-full rounded-full", full ? "bg-danger" : "bg-brand")} style={{ width: `${(sources.length / MAX_IMPORTS) * 100}%` }} />
            </div>
          </div>
        </div>
        {sources.length === 0 ? (
          <div className="grid justify-items-center gap-2 rounded-3xl border border-dashed border-border p-8 text-center text-muted">
            <BookOpenText className="size-8" aria-hidden />
            <p>Nenhum texto ainda. Comece por algo que você gosta: a letra da sua música favorita funciona muito bem.</p>
          </div>
        ) : (
          <ul className="grid gap-3">
            {sources.map((s) => {
              const pct = Math.round((s.knownRatio ?? 0) * 100);
              const words = s.rawText.split(/\s+/).filter(Boolean).length;
              const r = readability(pct);
              return (
                <li key={s.id}>
                  <Link href={`/import/${s.id}`} className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-2">
                    <Ring value={pct}>
                      <span className="text-xs font-bold tabular-nums">{pct}%</span>
                    </Ring>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{s.title}</p>
                      <p className="text-sm text-muted">
                        <span aria-hidden>{courseInfo(s.courseId).flag}</span> {words} palavras · {fmt.format(s.createdAt)} · <span className={r.tone}>{r.label}</span>
                      </p>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
