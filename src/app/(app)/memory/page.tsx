import type { Metadata } from "next";
import Link from "next/link";
import { Brain, Clock, Flame, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { hasAudio } from "@/server/content";
import { audioUrl } from "@/server/content/public";
import { memoryMap } from "@/server/services/review";
import { getViewer } from "@/server/services/user";
import { MemoryMap } from "./memory-map";

export const metadata: Metadata = { title: "Mapa da memória" };

const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" });
const dayLabel = (date: string, i: number) => (i === 0 ? "Hoje" : i === 1 ? "Amanhã" : weekday.format(new Date(`${date}T12:00:00Z`)).replace(".", ""));

export default async function MemoryPage() {
  const v = await getViewer();
  const mem = await memoryMap(v.user.id, v.courseId, v.user.timezone);
  const active = mem.items.filter((i) => !i.suspended);
  const mastered = mem.items.filter((i) => i.mastered).length;
  const fading = active.filter((i) => i.strength < 80).length; // same cut as the "Firme" band on the map
  const avg = active.length ? Math.round(active.reduce((s, i) => s + i.strength, 0) / active.length) : 0;
  const peak = Math.max(1, ...mem.forecast.map((f) => f.count));
  const r = 46;
  const circ = 2 * Math.PI * r;

  const stats = [
    { icon: Brain, label: "palavras", value: mem.items.length, tone: "bg-brand-soft text-brand" },
    { icon: Sparkles, label: "dominadas", value: mastered, tone: "bg-success-soft text-success" },
    { icon: Flame, label: "enfraquecendo", value: fading, tone: "bg-fire/15 text-fire" },
    { icon: Clock, label: "para revisar", value: mem.dueNow, tone: "bg-warn/20 text-warn" },
  ];

  return (
    <div className="mx-auto grid max-w-6xl gap-8 md:gap-10">
      <header className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-card md:grid-cols-[auto_1fr_auto] md:items-center md:gap-10 md:p-8">
        <div className="relative mx-auto size-32 md:size-36" role="img" aria-label={`Força média da memória: ${avg}%`}>
          <svg viewBox="0 0 110 110" className="size-full -rotate-90" aria-hidden>
            <defs>
              <linearGradient id="mem-ring" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="var(--brand)" />
                <stop offset="1" stopColor="var(--success)" />
              </linearGradient>
            </defs>
            <circle cx="55" cy="55" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="9" />
            <circle cx="55" cy="55" r={r} fill="none" stroke="url(#mem-ring)" strokeWidth="9" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - avg / 100)} />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <p className="font-display text-3xl font-extrabold tabular-nums">{avg}%</p>
            <p className="text-xs text-muted">força média</p>
          </div>
        </div>
        <div className="grid gap-2 text-center md:text-left">
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Mapa da memória</h1>
          <p className="text-muted">Cada palavra que você estudou, com o quanto você lembra dela hoje. Sem revisão a memória enfraquece; cada revisão faz ela durar mais.</p>
        </div>
        {mem.dueNow > 0 && (
          <Link href="/review" className={cn(buttonVariants({ size: "lg" }), "justify-self-center")}>
            Revisar {mem.dueNow} agora
          </Link>
        )}
      </header>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:gap-4">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", s.tone)}><s.icon className="size-5" /></span>
            <div>
              <p className="font-display text-2xl font-extrabold tabular-nums md:text-3xl">{s.value}</p>
              <p className="text-sm text-muted">{s.label}</p>
            </div>
          </Card>
        ))}
      </div>

      {mem.items.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Card className="grid gap-4">
            <h2 className="text-lg font-bold">Revisões dos próximos dias</h2>
            <ol className="grid h-36 grid-cols-7 items-end gap-2">
              {mem.forecast.map((f, i) => (
                <li key={f.date} className="grid h-full grid-rows-[auto_1fr_auto] justify-items-center gap-1 text-center">
                  <span className="text-xs font-bold tabular-nums">{f.count || ""}</span>
                  <span className="flex w-full items-end">
                    <span className={cn("block w-full rounded-t-lg", i === 0 ? "bg-gradient-to-t from-brand to-fire-2" : "bg-brand/35")} style={{ height: `${Math.max(4, (f.count / peak) * 100)}%` }} />
                  </span>
                  <span className="text-xs capitalize text-muted">{dayLabel(f.date, i)}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="grid content-start gap-4">
            <h2 className="text-lg font-bold">Por nível</h2>
            <ul className="grid gap-3">
              {Object.entries(mem.byLevel).map(([level, s]) => (
                <li key={level} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="rounded-full bg-brand px-2 py-0.5 text-center text-xs font-bold text-brand-fg">{level}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="fill-in block h-full rounded-full bg-gradient-to-r from-brand to-success" style={{ width: `${(s.mastered / s.total) * 100}%` }} />
                  </span>
                  <span className="tabular-nums text-muted"><b className="text-fg">{s.mastered}</b>/{s.total} dominadas</span>
                </li>
              ))}
            </ul>
            {mem.forgettingTomorrow > 0 && <p className="rounded-2xl bg-brand-soft p-3 text-sm text-brand">Amanhã {mem.forgettingTomorrow} {mem.forgettingTomorrow === 1 ? "palavra começa" : "palavras começam"} a enfraquecer. Uma revisão hoje segura todas.</p>}
          </Card>
        </div>
      )}

      <MemoryMap
        lang={v.course.lang}
        accent={v.accent}
        items={mem.items.map(({ audio, due, ...i }) => ({ ...i, due: due.toISOString(), audioUrl: audio && hasAudio(v.courseId, v.accent, audio) ? audioUrl(v.courseId, v.accent, audio) : undefined }))}
      />
    </div>
  );
}
