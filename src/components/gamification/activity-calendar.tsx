import { Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";

/** Last 4 months of activity: XP intensity per day, snowflake when a freeze covered it. */
export function ActivityCalendar({ days, today }: { days: { date: string; xp: number; freeze: boolean }[]; today: string }) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const end = new Date(`${today}T12:00:00Z`);
  const cells: { date: string; xp: number; freeze: boolean }[] = [];
  const startOffset = (end.getUTCDay() + 6) % 7; // align weeks on Monday
  for (let i = 7 * 16 + startOffset; i >= 0; i--) {
    const date = new Date(end.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    cells.push(byDate.get(date) ?? { date, xp: 0, freeze: false });
  }
  const level = (xp: number) => (xp === 0 ? 0 : xp < 20 ? 1 : xp < 50 ? 2 : 3);
  return (
    // rtl container: on narrow screens the scroll starts at today, not at four months ago.
    <div className="overflow-x-auto" dir="rtl">
      <ol dir="ltr" className="grid w-max grid-flow-col grid-rows-7 gap-1" aria-label="Calendário de atividade">
        {cells.map((c) => (
          <li
            key={c.date}
            title={`${c.date}: ${c.freeze ? "protetor usado" : `${c.xp} XP`}`}
            className={cn(
              "grid size-4 place-items-center rounded-[4px]",
              c.freeze ? "bg-lang-en/30" : ["bg-surface-2", "bg-fire/35", "bg-fire/65", "bg-fire"][level(c.xp)],
              c.date === today && "ring-2 ring-brand",
            )}
          >
            {c.freeze && <Snowflake className="size-3 text-lang-en" aria-label="protetor de sequência" />}
          </li>
        ))}
      </ol>
    </div>
  );
}
