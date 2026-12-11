import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getSession } from "@/server/auth";
import { adminEmails } from "@/server/env";
import { hardestExercises } from "@/server/services/reports";

export const metadata: Metadata = { title: "Exercícios difíceis (admin)", robots: { index: false } };

/** Where content is probably wrong: highest error rate in the last 30 days, with the wrong answers people typed. */
export default async function HardExercisesPage() {
  const s = await getSession();
  if (!s || !adminEmails.includes(s.user.email.toLowerCase())) notFound();
  const rows = await hardestExercises();

  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      <header className="grid gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          <Link href="/admin/usage" className="hover:underline">Admin</Link>
        </p>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Exercícios com mais erro</h1>
        <p className="text-muted">
          Últimos 30 dias, só exercícios com 8 respostas ou mais. Erro alto pode ser exercício difícil de verdade, ou resposta certa que o curso não aceita: olhe as respostas
          erradas mais comuns. Se uma delas estiver certa, inclua em <code>accepted</code> no <code>content/**/*.yaml</code>.
        </p>
      </header>
      {!rows.length && <p className="text-muted">Ainda não há respostas suficientes.</p>}
      <ol className="grid gap-3">
        {rows.map((r) => (
          <li key={r.exerciseId}>
            <Card className="grid gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid min-w-0 gap-1">
                  <code className="truncate text-xs text-muted">{r.exerciseId}</code>
                  {r.prompt ? <p className="text-lg">{r.prompt}</p> : <p className="text-danger">Exercício não existe mais no conteúdo.</p>}
                  <p className="text-xs text-muted">
                    {r.type} · {r.n} respostas de {r.users} {r.users === 1 ? "pessoa" : "pessoas"}
                  </p>
                </div>
                <p className={cn("font-display text-2xl font-extrabold tabular-nums", r.wrongPct >= 50 ? "text-danger" : r.wrongPct >= 30 ? "text-fire" : "text-fg")}>
                  {r.wrongPct}% <span className="text-sm font-semibold text-muted">erro</span>
                  {r.almostPct > 0 && <span className="block text-right text-xs font-semibold text-muted">{r.almostPct}% quase</span>}
                </p>
              </div>
              {r.official.length > 0 && (
                <div className="text-sm">
                  <p className="font-semibold">Aceitas hoje</p>
                  <p className="text-muted">{r.official.join(" · ")}</p>
                </div>
              )}
              {r.topWrong.length > 0 && (
                <div className="text-sm">
                  <p className="font-semibold">Erradas mais comuns</p>
                  <ul className="grid gap-1">
                    {r.topWrong.map(([t, c]) => (
                      <li key={t} className="flex justify-between gap-3 rounded-xl bg-surface-2 px-3 py-1.5">
                        <q className="min-w-0 break-words">{t}</q>
                        <span className="shrink-0 tabular-nums text-muted">{c}×</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
