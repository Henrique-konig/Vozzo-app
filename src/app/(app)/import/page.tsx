import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { db } from "@/server/db";
import { MAX_IMPORTS } from "@/server/services/practice";
import { getViewer } from "@/server/services/user";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Importar texto" };

export default async function ImportPage() {
  const v = await getViewer();
  const sources = await db.importedSource.findMany({ where: { userId: v.user.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, knownRatio: true, createdAt: true } });
  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Aprender com o que você lê</h1>
        <p className="text-muted">Cole uma letra de música, legenda, notícia ou e-mail em {v.course.name.toLowerCase()}. Mostramos quanto você já entende e quais palavras aparecem mais.</p>
      </header>
      <ImportForm langName={v.course.name.toLowerCase()} lang={v.course.lang} />
      <section aria-labelledby="mine" className="grid gap-3">
        <h2 id="mine" className="text-xl font-bold">
          Seus textos <span className="text-sm font-normal text-muted">({sources.length}/{MAX_IMPORTS})</span>
        </h2>
        {sources.map((s) => (
          <Link key={s.id} href={`/import/${s.id}`}>
            <Card className="flex items-center justify-between transition-colors hover:bg-surface-2">
              <span className="font-semibold">{s.title}</span>
              <span className="text-sm text-muted tabular-nums">{Math.round((s.knownRatio ?? 0) * 100)}% conhecido</span>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
