import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mic } from "lucide-react";
import { Card } from "@/components/ui/card";
import { db } from "@/server/db";
import type { ImportAnalysis } from "@/server/domain/import-text";
import { getViewer } from "@/server/services/user";
import { DeleteImport } from "./delete-import";

export const metadata: Metadata = { title: "Texto importado" };

export default async function ImportedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getViewer();
  const src = await db.importedSource.findFirst({ where: { id, userId: v.user.id } });
  if (!src) notFound();
  const a = src.sentences as Pick<ImportAnalysis, "sentences" | "topNew">;
  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{src.title}</h1>
          <p className="text-muted">
            Você já conhece <strong className="text-brand">{Math.round((src.knownRatio ?? 0) * 100)}%</strong> das palavras deste texto.
          </p>
        </div>
        <DeleteImport id={src.id} />
      </header>
      {!!a.topNew.length && (
        <Card>
          <h2 className="mb-2 font-bold">Palavras novas mais frequentes</h2>
          <ul className="flex flex-wrap gap-2" lang={v.course.lang}>
            {a.topNew.map((w) => (
              <li key={w.word} className="rounded-full bg-surface-2 px-3 py-1 text-sm">
                {w.word} <span className="text-muted">×{w.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ol className="grid gap-3" lang={v.course.lang}>
        {a.sentences.map((s, k) => {
          const unknown = new Set(s.unknown);
          return (
            <li key={k} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
              <p>
                {s.text.split(/(\s+)/).map((tok, j) => {
                  const w = tok.toLowerCase().replace(/[^a-z']/g, "");
                  return unknown.has(w) ? <mark key={j} className="rounded bg-brand-soft px-0.5 text-inherit">{tok}</mark> : tok;
                })}
              </p>
              {s.text.length <= 300 && (
                <Link href={`/speak?text=${encodeURIComponent(s.text)}`} className="shrink-0 rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-brand" aria-label="Praticar pronúncia desta frase">
                  <Mic className="size-5" />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
