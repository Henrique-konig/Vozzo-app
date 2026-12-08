import type { Metadata } from "next";
import { TIER_GRADIENT, TIER_PT, type TierName } from "@/components/gamification/achievement-badge";
import { AchievementsBrowser, type AchievementView } from "@/components/gamification/achievements-browser";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { achievements, collectStats } from "@/server/services/achievements";
import { progressOf } from "@/server/domain/achievements/engine";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Conquistas" };

const GROUP: Record<string, string> = {
  streak: "Sequência",
  total_xp: "XP",
  lessons_completed: "Lições",
  perfect_lessons: "Lições",
  level_reached: "Nível",
  words_mastered: "Memória",
  reviews_done: "Memória",
  exams_taken: "Provas",
  exam_score: "Provas",
  following: "Pessoas",
  followers: "Pessoas",
  courses: "Pessoas",
  journal_entries: "Diário",
  time_of_day: "Secretas",
  comeback: "Secretas",
};
const TIERS: TierName[] = ["bronze", "silver", "gold", "legendary"];
/** Where each kind of achievement is earned. */
const WHERE: Record<string, { href: string; label: string }> = {
  streak: { href: "/learn", label: "Estudar hoje" },
  total_xp: { href: "/learn", label: "Fazer uma lição" },
  lessons_completed: { href: "/learn", label: "Fazer uma lição" },
  perfect_lessons: { href: "/learn", label: "Fazer uma lição" },
  level_reached: { href: "/exam", label: "Ver a prova" },
  words_mastered: { href: "/review", label: "Revisar" },
  reviews_done: { href: "/review", label: "Revisar" },
  exams_taken: { href: "/exam", label: "Ver a prova" },
  exam_score: { href: "/exam", label: "Ver a prova" },
  following: { href: "/people", label: "Achar pessoas" },
  followers: { href: "/people", label: "Achar pessoas" },
  courses: { href: "/courses", label: "Ver cursos" },
  journal_entries: { href: "/journal", label: "Escrever no diário" },
};
/** Below this many learners a percentage says more about chance than rarity. */
const MIN_USERS_FOR_RARITY = 20;

export default async function AchievementsPage() {
  const v = await getViewer();
  const [rows, stats, users, owners] = await Promise.all([
    db.userAchievement.findMany({ where: { userId: v.user.id } }),
    collectStats(db, v.user.id),
    db.user.count(),
    db.userAchievement.groupBy({ by: ["achievementId"], where: { unlockedAt: { not: null } }, _count: { _all: true } }),
  ]);
  const share = new Map(owners.map((o) => [o.achievementId, o._count._all / Math.max(1, users)]));
  const byId = new Map(rows.map((r) => [r.achievementId, r]));
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

  const items: AchievementView[] = achievements.map((a) => {
    const unlockedAt = byId.get(a.id)?.unlockedAt;
    const [now, target] = progressOf(a.rule, stats);
    const hidden = !!a.secret && !unlockedAt;
    return {
      id: a.id,
      title: hidden ? "Secreta" : a.title,
      description: hidden ? "Continue estudando para descobrir." : a.description,
      icon: a.icon,
      tier: a.tier,
      group: a.secret ? "Secretas" : (GROUP[a.rule.type] ?? "Outras"),
      done: !!unlockedAt,
      hidden,
      date: unlockedAt ? fmt.format(unlockedAt) : undefined,
      isNew: !!unlockedAt && !byId.get(a.id)?.seen,
      rarity: users >= MIN_USERS_FOR_RARITY && !hidden ? Math.round((share.get(a.id) ?? 0) * 100) : undefined,
      where: unlockedAt || hidden ? undefined : WHERE[a.rule.type],
      // Level and one-off rules have no meaningful count: no bar for them.
      progress:
        !unlockedAt && !hidden && target > 1 && a.rule.type !== "level_reached"
          ? { now: Math.min(now, target), target, unit: a.rule.type === "exam_score" ? "%" : "" }
          : undefined,
    };
  });
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  const r = 52;
  const circ = 2 * Math.PI * r;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 md:gap-10">
      <AchievementsBrowser
        items={items}
        header={
          <header className="grid items-center gap-6 rounded-3xl border border-border bg-surface p-6 shadow-card md:grid-cols-[auto_1fr] md:gap-10 md:p-8">
            <div className="relative mx-auto size-36 md:size-40">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
                <defs>
                  <linearGradient id="ach-ring" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="var(--brand)" />
                    <stop offset="1" stopColor="var(--fire-2)" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke="url(#ach-ring)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - done / items.length)}
                  className="transition-[stroke-dashoffset] duration-1000"
                />
              </svg>
              <div className="absolute inset-0 grid place-content-center text-center">
                <p className="font-display text-4xl font-extrabold tabular-nums">{done}</p>
                <p className="text-xs text-muted">de {items.length}</p>
              </div>
            </div>
            <div className="grid gap-4 text-center md:text-left">
              <div>
                <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Conquistas</h1>
                <p className="mt-1 text-muted">{pct}% da coleção. Cada selo marca um hábito que você construiu.</p>
              </div>
              <ul className="flex flex-wrap justify-center gap-2 md:justify-start">
                {TIERS.map((t) => {
                  const all = items.filter((i) => i.tier === t);
                  return (
                    <li key={t} className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1.5 pl-1.5 pr-3 text-sm">
                      <span className={cn("size-5 rounded-full bg-gradient-to-br", TIER_GRADIENT[t])} />
                      <span className="font-semibold">{TIER_PT[t]}</span>
                      <span className="tabular-nums text-muted">
                        {all.filter((i) => i.done).length}/{all.length}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </header>
        }
      />
    </div>
  );
}
