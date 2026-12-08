"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { AchievementBadge, TIER_PT, type TierName } from "./achievement-badge";

export type AchievementView = {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: TierName;
  group: string;
  done: boolean;
  hidden: boolean;
  date?: string;
  progress?: { now: number; target: number; unit: string };
};

const FILTERS = { all: "Todas", done: "Conquistadas", todo: "Faltando" } as const;
type Filter = keyof typeof FILTERS;
const ratio = (a: AchievementView) => (a.progress ? a.progress.now / a.progress.target : 0);

function Bar({ p }: { p: NonNullable<AchievementView["progress"]> }) {
  return (
    <div className="grid w-full gap-1">
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-brand to-fire-2" initial={{ width: 0 }} whileInView={{ width: `${(p.now / p.target) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: "easeOut" }} />
      </div>
      <p className="text-xs tabular-nums text-muted">
        {p.now.toLocaleString("pt-BR")}{p.unit} / {p.target.toLocaleString("pt-BR")}{p.unit}
      </p>
    </div>
  );
}

function Tile({ a, i }: { a: AchievementView; i: number }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 12) * 0.03 }}
      whileHover={{ y: -4 }}
      className={cn("relative grid content-start justify-items-center gap-2 rounded-3xl border bg-surface p-5 text-center shadow-card", a.done ? "border-border" : "border-dashed border-border/80")}
    >
      {a.done && (
        <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-success text-white" aria-label="conquistada">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
      <AchievementBadge icon={a.icon} tier={a.tier} done={a.done} hidden={a.hidden} className="size-16 md:size-20" />
      <p className="mt-1 font-display font-extrabold leading-tight">{a.title}</p>
      <p className="text-sm text-muted">{a.description}</p>
      <div className="mt-auto grid w-full justify-items-center gap-2 pt-2">
        {a.progress && <Bar p={a.progress} />}
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{TIER_PT[a.tier]}{a.date && ` · ${a.date}`}</span>
      </div>
    </motion.li>
  );
}

export function AchievementsBrowser({ items }: { items: AchievementView[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const next = items.filter((a) => !a.done && ratio(a) > 0 && ratio(a) < 1).sort((a, b) => ratio(b) - ratio(a)).slice(0, 3);
  const shown = items.filter((a) => filter === "all" || (filter === "done") === a.done);
  const groups = [...new Set(shown.map((a) => a.group))];
  const count = (f: Filter) => items.filter((a) => f === "all" || (f === "done") === a.done).length;

  return (
    <div className="grid gap-10">
      {next.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-xl font-bold">Quase lá</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {next.map((a) => (
              <li key={a.id} className="flex items-center gap-4 rounded-3xl border border-border bg-gradient-to-br from-brand-soft/60 to-surface p-4 shadow-card">
                <AchievementBadge icon={a.icon} tier={a.tier} className="size-14 shrink-0" />
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="truncate font-bold">{a.title}</p>
                  {a.progress && <Bar p={a.progress} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex gap-2" role="tablist" aria-label="Filtrar conquistas">
        {(Object.keys(FILTERS) as Filter[]).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn("rounded-full px-3.5 py-2 text-sm font-semibold transition-colors sm:px-4", filter === f ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:text-fg")}
          >
            {FILTERS[f]} <span className="tabular-nums opacity-70">{count(f)}</span>
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g} className="grid gap-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">{g}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 md:gap-4">
            {shown.filter((a) => a.group === g).map((a, i) => <Tile key={a.id} a={a} i={i} />)}
          </ul>
        </section>
      ))}
      {shown.length === 0 && <p className="text-center text-muted">Nada por aqui ainda. A primeira chega com a primeira lição.</p>}
    </div>
  );
}
