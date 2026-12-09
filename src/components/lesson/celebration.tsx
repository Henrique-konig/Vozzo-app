"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { animate, motion, useReducedMotion } from "motion/react";
import confetti from "canvas-confetti";
import { fx } from "@/lib/sound";
import { Snowflake, Target, Zap } from "lucide-react";
import { AchievementBadge, type TierName } from "../gamification/achievement-badge";
import { buttonVariants } from "../ui/button";
import { StreakFlame } from "../gamification/streak-flame";

export type Summary = {
  xp: { total: number; awarded: number; base: number; firstTry: number; perfect: number; combo: number; accuracy: number; isPerfect: boolean };
  activity: {
    streak: { current: number; firstToday: boolean; freezeEarned: boolean; milestone: number | null; reset: boolean };
    dailyXp: number;
    newAchievements: { id: string; title: string; description: string; tier: string }[];
  };
};

/** `noun` names the session in the title: "Lição" or "Revisão". */
export function Celebration({ summary, backTo = "/learn", noun = "Lição" }: { summary: Summary; backTo?: string; noun?: "Lição" | "Revisão" }) {
  const reduce = useReducedMotion();
  const [xp, setXp] = useState(0);
  const { streak } = summary.activity;

  useEffect(() => {
    // Sound sequence: result, then streak, then the first new achievement — spaced so they never overlap.
    const timers = [setTimeout(() => fx(summary.xp.isPerfect ? "perfect" : "finish"), 50)];
    if (streak.firstToday) timers.push(setTimeout(() => fx("streak"), 950));
    if (summary.activity.newAchievements.length) timers.push(setTimeout(() => fx("achievement"), streak.firstToday ? 1900 : 1100));
    return () => timers.forEach(clearTimeout);
  }, [summary, streak.firstToday]);

  useEffect(() => {
    const c = animate(0, summary.xp.awarded, { duration: reduce ? 0 : 1.2, ease: "easeOut", onUpdate: (v) => setXp(Math.round(v)) });
    if (!reduce) {
      confetti({ particleCount: summary.xp.isPerfect ? 160 : 90, spread: 80, origin: { y: 0.35 }, colors: ["#7c5cff", "#ff8a3d", "#22c55e", "#ffd166"] });
      if (streak.milestone) setTimeout(() => confetti({ particleCount: 220, spread: 120, startVelocity: 45, origin: { y: 0.5 } }), 700);
    }
    return () => c.stop();
  }, [summary, reduce, streak.milestone]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-5 py-10 text-center">
      <motion.h1 initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-4xl font-extrabold">
        {summary.xp.isPerfect ? `${noun} perfeita!` : `${noun} concluída!`}
      </motion.h1>

      {streak.firstToday && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid justify-items-center gap-2">
          <StreakFlame status="lit" count={streak.current} size={88} ignite className="text-6xl" />
          <p className="font-semibold">
            {streak.milestone ? `${streak.milestone} dias seguidos! Marco histórico 🎉` : streak.reset ? "Nova sequência começando — bora!" : `${streak.current} ${streak.current === 1 ? "dia" : "dias"} de sequência`}
          </p>
          {streak.freezeEarned && (
            <p className="inline-flex items-center gap-1 text-sm text-lang-en">
              <Snowflake className="size-4" /> Você ganhou um protetor de sequência!
            </p>
          )}
        </motion.div>
      )}

      <div className="grid w-full grid-cols-2 gap-3">
        <Stat icon={<Zap className="size-5 fill-brand text-brand" />} label="XP ganho" value={`+${xp}`} />
        <Stat icon={<Target className="size-5 text-success" />} label="Precisão" value={`${Math.round(summary.xp.accuracy * 100)}%`} />
      </div>

      {(() => {
        const parts = [
          { label: "base", v: summary.xp.base },
          { label: "de primeira", v: summary.xp.firstTry },
          { label: "combo", v: summary.xp.combo },
          { label: "perfeita", v: summary.xp.perfect },
        ].filter((x) => x.v > 0);
        return parts.length > 1 ? (
          <ul className="-mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold text-muted" aria-label="De onde veio o XP">
            {parts.map((x) => (
              <li key={x.label} className="rounded-full bg-surface-2 px-2.5 py-1">
                +{x.v} {x.label}
              </li>
            ))}
            {summary.xp.awarded < summary.xp.total && <li className="rounded-full bg-surface-2 px-2.5 py-1">limite diário de revisão</li>}
          </ul>
        ) : null;
      })()}

      {summary.activity.newAchievements.length > 0 && (
        <div className="grid w-full gap-2">
          {summary.activity.newAchievements.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 + i * 0.25 }} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left shadow-card">
              <AchievementBadge icon="Trophy" tier={a.tier as TierName} className="size-12 shrink-0" />
              <div>
                <p className="font-bold">{a.title}</p>
                <p className="text-sm text-muted">{a.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Link href={backTo} className={buttonVariants({ size: "lg", className: "w-full" })} autoFocus>
        Continuar
      </Link>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border-2 border-border bg-surface p-4">
      <p className="flex items-center justify-center gap-1 text-sm font-semibold text-muted">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
