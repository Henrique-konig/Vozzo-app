import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { AudioButton } from "@/components/lesson/audio-button";
import { getSession } from "@/server/auth";
import { adminEmails } from "@/server/env";
import { openExerciseReports, REPORT_KINDS } from "@/server/services/reports";
import { ResolveButton } from "./resolve-button";

export const metadata: Metadata = { title: "Problemas reportados (admin)", robots: { index: false } };

/** Content fixes queue: what users flagged in lessons, most reported first. */
export default async function ReportsPage() {
  const s = await getSession();
  if (!s || !adminEmails.includes(s.user.email.toLowerCase())) notFound();
  const groups = await openExerciseReports();

  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      <header className="grid gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          <Link href="/admin/usage" className="hover:underline">Admin</Link>
        </p>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Problemas reportados</h1>
        <p className="text-muted">
          {groups.length ? `${groups.length} ${groups.length === 1 ? "exercício" : "exercícios"} com problema em aberto.` : "Nada em aberto."} Corrija em <code>content/**/*.yaml</code> (o id diz curso, nível, unidade e lição), rode{" "}
          <code>npm run content:build</code> e marque como resolvido.
        </p>
      </header>
      {groups.map((g) => (
        <Card key={g.exerciseId} className="grid gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <code className="text-xs text-muted">{g.exerciseId}</code>
              <p className="font-bold">
                {g.type} · {g.reports.length} {g.reports.length === 1 ? "relato" : "relatos"}
              </p>
              {g.prompt && <p className="text-lg">{g.prompt}</p>}
            </div>
            <ResolveButton exerciseId={g.exerciseId} />
          </div>
          <div className="grid gap-1 text-sm">
            <p className="font-semibold">Respostas aceitas hoje</p>
            <ul className="list-inside list-disc text-muted">
              {g.official.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
          {g.audio.length > 0 && (
            <div className="flex flex-wrap gap-4 text-sm">
              {g.audio.map((a) => (
                <div key={a.accent} className="flex items-center gap-2">
                  <span className="font-semibold">{a.accent}</span>
                  <AudioButton url={a.url} accent={a.accent} />
                </div>
              ))}
            </div>
          )}
          <ul className="grid gap-2">
            {g.reports.map((r) => (
              <li key={r.id} className="grid gap-0.5 rounded-2xl bg-surface-2 p-3 text-sm">
                <p className="font-semibold">{REPORT_KINDS[r.kind] ?? r.kind}</p>
                {r.answer && (
                  <p>
                    Respondeu: <q>{r.answer}</q>
                  </p>
                )}
                {r.note && <p className="text-muted">“{r.note}”</p>}
                <p className="text-xs text-muted">{r.at.toISOString().slice(0, 10)}</p>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
