import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getSession } from "@/server/auth";
import { adminEmails } from "@/server/env";
import { DB_LIMIT_MB, RETENTION_DAYS, retentionStats, usageStats } from "@/server/services/admin";

export const metadata: Metadata = { title: "Uso (admin)", robots: { index: false } };

/** Free-tier watch: keep the Neon project under its storage limit. */
export default async function UsagePage() {
  const s = await getSession();
  if (!s || !adminEmails.includes(s.user.email.toLowerCase())) notFound();
  const [u, exerciseReports, retention] = await Promise.all([usageStats(), db.exerciseReport.count({ where: { status: "open" } }), retentionStats()]);
  const pct = Math.min(100, (u.dbMb / DB_LIMIT_MB) * 100);
  const max = Math.max(1, ...u.lessons.map((d) => d.n));
  const stats: [string, number, string?][] = [
    ["Usuários", u.users, `+${u.newUsers7} em 7 dias`],
    ["Ativos (7 dias)", u.active7, `${u.active30} em 30 dias`],
    ["Lições hoje (UTC)", u.lessons.at(-1)?.n ?? 0],
    ["Respostas guardadas", u.answers, "apagadas após 30 dias"],
    ["Diários (7 dias)", u.journal],
    ["Pronúncias (7 dias)", u.speak],
    ["Textos importados", u.imports],
    ["Denúncias abertas", u.reports.length],
  ];

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:gap-10">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Admin</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Uso</h1>
        <Link href="/admin/reports" className="mt-3 inline-flex font-semibold text-brand hover:underline">
          Problemas reportados nos exercícios: {exerciseReports} em aberto →
        </Link>
        <Link href="/admin/exercises" className="mt-1 flex font-semibold text-brand hover:underline">
          Exercícios com mais erro (30 dias) →
        </Link>
      </header>

      <Card className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Banco (Neon Free)</h2>
          <p className="font-display text-2xl font-extrabold tabular-nums">
            {u.dbMb.toFixed(1)} <span className="text-base text-muted">/ {DB_LIMIT_MB} MB</span>
          </p>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-surface-2" role="meter" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Uso do banco">
          <div className={cn("fill-in h-full rounded-full", pct > 80 ? "bg-danger" : pct > 60 ? "bg-fire" : "bg-success")} style={{ width: `${pct}%` }} />
        </div>
        {pct > 80 && (
          <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm font-semibold text-danger">
            Acima de 80% do limite grátis. Reduza a retenção de respostas (hoje 30 dias, em /api/cron/prune) antes de bater o teto.
          </p>
        )}
        <ul className="grid gap-1 text-sm">
          {u.tables.map((t) => (
            <li key={t.name} className="flex justify-between gap-3">
              <code className="truncate">{t.name}</code>
              <span className="tabular-nums text-muted">{t.mb.toFixed(1)} MB</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([k, val, sub]) => (
          <Card key={k} className="p-4 md:p-5">
            <p className="font-display text-2xl font-extrabold tabular-nums">{val}</p>
            <p className="text-sm text-muted">{k}</p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </Card>
        ))}
      </div>

      <Card className="grid gap-4">
        <div className="grid gap-1">
          <h2 className="text-lg font-bold">Retenção</h2>
          <p className="text-sm text-muted">
            Quem se cadastrou nos últimos {RETENTION_DAYS} dias e voltou. D1: no dia seguinte. D7: em algum dia entre o 7º e o 13º. D30: entre o 30º e o 36º. Só conta quem
            já passou da janela.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-3">
          {retention.map((r) => (
            <div key={r.key} className="rounded-2xl bg-surface-2 p-3 md:p-4">
              <dt className="text-sm font-semibold text-muted">{r.label}</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums">{r.pct === null ? "—" : `${r.pct}%`}</dd>
              <dd className="text-xs text-muted">
                {r.retained} de {r.eligible}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Lições concluídas · 14 dias (UTC)</h2>
        <ol className="flex h-32 items-end gap-1.5">
          {u.lessons.map((d) => (
            <li key={d.day} className="grid h-full flex-1 items-end" title={`${d.day}: ${d.n}`}>
              <span className="sr-only">
                {d.day}: {d.n}
              </span>
              <div className="rounded-t-md bg-brand" style={{ height: `${Math.max(2, (d.n / max) * 100)}%`, opacity: d.n ? 1 : 0.25 }} />
            </li>
          ))}
        </ol>
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>{u.lessons[0].day.slice(5)}</span>
          <span>máx. {max}</span>
          <span>hoje</span>
        </div>
      </Card>

      <section aria-labelledby="rep" className="grid gap-2">
        <h2 id="rep" className="text-xl font-bold">
          Denúncias abertas
        </h2>
        {!u.reports.length && <p className="text-muted">Nenhuma.</p>}
        <ul className="grid gap-2">
          {u.reports.map((r) => (
            <li key={r.id} className="grid gap-1 rounded-2xl border border-border bg-surface p-3 text-sm">
              <p>{r.reason}</p>
              <p className="text-xs text-muted">
                alvo <code>{r.targetUserId}</code> · por <code>{r.reporterId}</code> · {r.createdAt.toISOString().slice(0, 10)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
