import type { Metadata } from "next";
import Link from "next/link";
import { content } from "@/server/content";
import { InstallBanner } from "@/components/install-app";
import { lessonPath } from "@/server/services/lesson";
import { dueCount } from "@/server/services/review";
import { getViewer } from "@/server/services/user";
import { Bento, Journey, type Hero, type JourneyLevel, type LessonState } from "./journey";

export const metadata: Metadata = { title: "Aprender" };

export default async function LearnPage() {
  const v = await getViewer();
  const [{ done, unlocked, current }, due] = await Promise.all([lessonPath(v.user.id, v.courseId), dueCount(v.user.id, v.courseId)]);
  const course = content.courses[v.courseId];

  const levels: JourneyLevel[] = [];
  for (const unitId of course.unitIds) {
    const unit = content.units[unitId];
    let level = levels.at(-1);
    if (level?.level !== unit.level) levels.push((level = { level: unit.level, done: 0, total: 0, units: [] }));
    const lessons = unit.lessonIds.map((id) => {
      const state: LessonState = done.has(id) ? "done" : id === current ? "current" : unlocked.has(id) ? "open" : "locked";
      return { id, title: content.lessons[id].title, state };
    });
    level.done += lessons.filter((l) => l.state === "done").length;
    level.total += lessons.length;
    level.units.push({ id: unitId, number: unit.number, title: unit.title, goal: unit.goal, lessons });
  }

  let hero: Hero = null;
  if (current) {
    const unit = content.units[content.lessons[current].unitId];
    hero = {
      lessonId: current,
      lessonTitle: content.lessons[current].title,
      unitTitle: unit.title,
      level: unit.level,
      unitDone: unit.lessonIds.filter((l) => done.has(l)).length,
      unitTotal: unit.lessonIds.length,
    };
  }
  const firstName = v.user.name.split(" ")[0];
  const total = levels.reduce((n, l) => n + l.total, 0);
  const doneAll = levels.reduce((n, l) => n + l.done, 0);
  const nowLevel = hero?.level ?? levels.find((l) => l.done < l.total)?.level ?? levels.at(-1)?.level;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
        <div>
          <p className="font-semibold text-muted">Olá, {firstName}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-5xl">O que vamos aprender hoje?</h1>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 w-40 overflow-hidden rounded-full bg-surface-2 md:w-56" aria-hidden>
              <div className="fill-in h-full rounded-full bg-gradient-to-r from-brand to-fire-2" style={{ width: `${total ? (doneAll / total) * 100 : 0}%` }} />
            </div>
            <p className="text-sm font-semibold text-muted tabular-nums">
              {nowLevel && <span className="text-fg">Nível {nowLevel} · </span>}
              {doneAll} de {total} lições
            </p>
          </div>
        </div>
        <Link href="/courses" className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-bold shadow-card hover:bg-surface-2">
          <span aria-hidden className="text-lg">{v.course.flag}</span> {v.course.name} <span className="text-muted">· trocar</span>
        </Link>
      </div>
      <InstallBanner />
      {!v.enrollment?.placementDone && done.size === 0 && (
        <Link href="/placement" className="mb-8 block rounded-3xl border-2 border-dashed border-brand/50 p-5 text-sm md:p-6 md:text-base font-semibold text-brand hover:bg-brand-soft">
          Já sabe um pouco de {v.course.name.toLowerCase()}? Faça o teste de nivelamento e pule o que já domina →
        </Link>
      )}
      <Bento hero={hero} todayXp={v.todayXp} goal={v.user.dailyXpGoal} due={due} />
      <h2 className="mb-4 mt-16 text-2xl font-bold md:mt-20 md:text-3xl">Sua jornada</h2>
      <Journey levels={levels} />
    </div>
  );
}
