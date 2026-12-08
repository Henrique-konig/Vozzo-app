import Link from "next/link";
import { BookOpen, Flame, RotateCcw, X } from "lucide-react";
import { LessonPlayer } from "@/components/lesson/player";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { content } from "@/server/content";
import { EXERCISES_PER_MINUTES } from "@/server/domain/daily-lesson";
import { lessonPath } from "@/server/services/lesson";
import { dueCount } from "@/server/services/review";
import { getViewer } from "@/server/services/user";

const SIZES = [5, 10, 15] as const;

/** More words waiting → longer session suggested. */
const suggest = (due: number) => (due >= 12 ? 15 : due >= 5 ? 10 : 5);

export default async function DailyPage({ searchParams }: { searchParams: Promise<{ min?: string }> }) {
  const { min } = await searchParams;
  const v = await getViewer();
  const minutes = SIZES.find((s) => String(s) === min);
  if (minutes) return <LessonPlayer start={{ kind: "daily", minutes }} accent={v.accent} soundOn={v.user.soundOn} />;

  const [due, { current }] = await Promise.all([dueCount(v.user.id, v.courseId), lessonPath(v.user.id, v.courseId)]);
  const next = current ? content.lessons[current] : undefined;
  const best = suggest(due);
  const goalLeft = Math.max(0, v.user.dailyXpGoal - v.todayXp);

  return (
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5 py-8">
      <Link href="/learn" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "-ml-2")} aria-label="Voltar">
        <X className="size-6" />
      </Link>
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">Lição do dia</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Quanto tempo você tem hoje?</h1>
        <p className="mt-2 text-muted">Cerca de 60% revisa o que você está esquecendo e 40% traz conteúdo novo.</p>
      </header>

      <ul className="grid gap-2 rounded-3xl border border-border bg-surface p-4 text-sm shadow-card">
        <li className="flex items-center gap-3">
          <RotateCcw className="size-5 shrink-0 text-brand" aria-hidden />
          <span>
            <b className="tabular-nums">{due}</b> {due === 1 ? "palavra para revisar" : "palavras para revisar"}
          </span>
        </li>
        {next && (
          <li className="flex items-center gap-3">
            <BookOpen className="size-5 shrink-0 text-brand" aria-hidden />
            <span className="min-w-0 truncate">
              Novo: <b>{next.title}</b>
            </span>
          </li>
        )}
        <li className="flex items-center gap-3">
          <Flame className="size-5 shrink-0 text-fire" aria-hidden />
          <span>{goalLeft ? `Faltam ${goalLeft} XP para a meta de hoje` : "Meta de hoje batida. Isto é bônus."}</span>
        </li>
      </ul>

      <div className="grid gap-3">
        {SIZES.map((s) => (
          <Link
            key={s}
            href={`/daily?min=${s}`}
            className={cn(
              "flex items-center gap-4 rounded-2xl border-2 p-4 transition-transform hover:-translate-y-0.5",
              s === best ? "border-brand bg-brand/10" : "border-border bg-surface",
            )}
          >
            <span className="w-12 text-center font-display text-3xl font-extrabold tabular-nums text-brand">{s}</span>
            <span className="flex-1">
              <span className="block font-bold">{s} minutos</span>
              <span className="text-sm text-muted">~{EXERCISES_PER_MINUTES[s]} exercícios</span>
            </span>
            {s === best && <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">Sugerido</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
