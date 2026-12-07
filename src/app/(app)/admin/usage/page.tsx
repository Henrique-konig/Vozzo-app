import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getSession } from "@/server/auth";
import { db } from "@/server/db";
import { adminEmails } from "@/server/env";
import { addDays, localDate } from "@/server/domain/dates";

export const metadata: Metadata = { title: "Uso (admin)", robots: { index: false } };

/** Free-tier watch: Neon Free has 0.5 GB storage and limited compute hours. Keep an eye on growth here. */
export default async function UsagePage() {
  const s = await getSession();
  if (!s || !adminEmails.includes(s.user.email.toLowerCase())) notFound();
  const today = localDate(new Date(), "UTC");
  const weekAgo = addDays(today, -6);
  const [users, active7, lessonsToday, answers, journal, speak, imports, reports, size] = await Promise.all([
    db.user.count(),
    db.dailyActivity.groupBy({ by: ["userId"], where: { localDate: { gte: weekAgo } } }).then((r) => r.length),
    db.lessonAttempt.count({ where: { completedAt: { gte: new Date(`${today}T00:00:00Z`) } } }),
    db.exerciseAnswer.count(),
    db.journalEntry.count({ where: { localDate: { gte: weekAgo } } }),
    db.pronunciationAttempt.count({ where: { createdAt: { gte: new Date(`${weekAgo}T00:00:00Z`) } } }),
    db.importedSource.count(),
    db.report.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.$queryRaw<{ bytes: bigint }[]>`SELECT pg_database_size(current_database()) AS bytes`,
  ]);
  const mb = Number(size[0]?.bytes ?? 0) / 1024 / 1024;
  const stats: [string, string][] = [
    ["Usuários", String(users)],
    ["Ativos (7 dias)", String(active7)],
    ["Lições hoje (UTC)", String(lessonsToday)],
    ["Respostas guardadas", String(answers)],
    ["Diários (7 dias)", String(journal)],
    ["Pronúncias (7 dias)", String(speak)],
    ["Textos importados", String(imports)],
    ["Banco (Neon Free: 512 MB)", `${mb.toFixed(1)} MB`],
  ];
  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:gap-10">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Uso</h1>
      {mb > 400 && <p role="alert" className="rounded-xl bg-danger/10 p-4 font-semibold text-danger">Banco acima de 400 MB. Rode a limpeza (cron prune) ou reduza a retenção antes de bater o limite grátis.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([k, val]) => (
          <Card key={k} className="p-4">
            <p className="font-display text-2xl font-extrabold tabular-nums">{val}</p>
            <p className="text-sm text-muted">{k}</p>
          </Card>
        ))}
      </div>
      <section aria-labelledby="rep">
        <h2 id="rep" className="mb-2 text-xl font-bold">Denúncias abertas</h2>
        {!reports.length && <p className="text-muted">Nenhuma.</p>}
        <ul className="grid gap-2">
          {reports.map((r) => (
            <li key={r.id} className="rounded-xl border border-border p-3 text-sm">
              <code>{r.targetUserId}</code> — {r.reason} <span className="text-muted">({r.createdAt.toISOString().slice(0, 10)})</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
