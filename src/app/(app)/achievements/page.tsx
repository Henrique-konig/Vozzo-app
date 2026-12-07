import type { Metadata } from "next";
import * as Icons from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { achievements } from "@/server/services/achievements";
import { progressOf } from "@/server/domain/achievements/engine";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Conquistas" };

const TIER = { bronze: "from-[#c98a5a] to-[#8a5a3a]", silver: "from-[#d6dbe4] to-[#8d96a8]", gold: "from-[#ffd35c] to-[#e09b1a]", legendary: "from-brand to-fire-2" } as const;

function Icon({ name, className }: { name: string; className?: string }) {
  const key = name.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("") as keyof typeof Icons;
  const C = (Icons[key] ?? Icons.Award) as React.ComponentType<{ className?: string }>;
  return <C className={className} />;
}

export default async function AchievementsPage() {
  const v = await getViewer();
  const rows = await db.userAchievement.findMany({ where: { userId: v.user.id } });
  const byId = new Map(rows.map((r) => [r.achievementId, r]));
  const unlocked = rows.filter((r) => r.unlockedAt).length;

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:gap-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Conquistas</h1>
        <p className="text-muted">{unlocked} de {achievements.length} desbloqueadas</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {achievements.map((a) => {
          const row = byId.get(a.id);
          const done = !!row?.unlockedAt;
          const hidden = a.secret && !done;
          const [, target] = progressOf(a.rule, { streak: 0, totalXp: 0, lessonsCompleted: 0, perfectLessons: 0, highestLevel: "A1", wordsMastered: 0, bestExamScore: 0, examsTaken: 0, localHour: null, followers: 0, following: 0, daysAway: 0, courses: 0, reviewsDone: 0, journalEntries: 0 });
          return (
            <li key={a.id} className={cn("grid justify-items-center gap-2 rounded-2xl border border-border bg-surface p-4 text-center shadow-card", !done && "opacity-80")}>
              <span className={cn("grid size-16 place-items-center rounded-2xl bg-gradient-to-br text-white", done ? TIER[a.tier] : "from-surface-2 to-border text-muted grayscale")}>
                {hidden ? <Icons.HelpCircle className="size-8" /> : <Icon name={a.icon} className="size-8" />}
              </span>
              <p className="font-bold">{hidden ? "Secreta" : a.title}</p>
              <p className="text-xs text-muted">{hidden ? "Continue estudando para descobrir." : a.description}</p>
              {!done && !hidden && target > 1 && <Progress value={((row?.progress ?? 0) / target) * 100} className="h-2" />}
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{a.tier}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
