import type { Metadata } from "next";
import { Ring } from "@/components/ui/ring";
import { COURSE_IDS, COURSES } from "@/lib/courses";
import { LEVEL_NAMES } from "@/lib/levels";
import { cn } from "@/lib/utils";
import { content, courseLessons } from "@/server/content";
import { completedLessonIds } from "@/server/services/lesson";
import { dueCount } from "@/server/services/review";
import { getViewer } from "@/server/services/user";
import { CourseButton } from "./course-button";

export const metadata: Metadata = { title: "Idiomas" };

export default async function CoursesPage() {
  const v = await getViewer();
  const available = COURSE_IDS.filter((c) => content.courses[c]).sort((a, b) => Number(b === v.courseId) - Number(a === v.courseId));
  const stats = await Promise.all(
    available.map(async (id) => {
      const e = v.user.enrollments.find((x) => x.courseId === id);
      const path = courseLessons(id);
      if (!e) return { id, e, total: path.length, done: 0, due: 0 };
      const [done, due] = await Promise.all([completedLessonIds(v.user.id, id), dueCount(v.user.id, id)]);
      return { id, e, total: path.length, done: path.filter((l) => done.has(l.id)).length, due };
    }),
  );

  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Idiomas</h1>
        <p className="mt-2 text-muted">Troque quando quiser. Cada idioma guarda o seu nível, XP e revisões.</p>
      </header>
      <ul className="grid gap-4">
        {stats.map(({ id, e, total, done, due }) => {
          const c = COURSES[id];
          const active = v.courseId === id;
          const pct = Math.round((done / total) * 100);
          const tracks = Object.keys(content.courses[id].tracks).length;
          return (
            <li key={id} className={cn("grid gap-4 rounded-3xl border-2 bg-surface p-5 shadow-card md:p-6", active ? "border-brand" : "border-border")}>
              <div className="flex items-center gap-4">
                <Ring value={pct} size={64}>
                  <span aria-hidden className="text-3xl">
                    {c.flag}
                  </span>
                </Ring>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold">{c.name}</h2>
                  <p className="text-sm text-muted">
                    {e ? `Nível ${e.estimatedLevel} · ${LEVEL_NAMES[e.estimatedLevel]}` : `${total} lições · ${tracks ? `${tracks} trilhas de profissão` : "A1 a C2 · trilhas de profissão em breve"}`}
                  </p>
                </div>
                <CourseButton courseId={id} name={c.name} active={active} started={!!e} />
              </div>
              {e && (
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {[
                    [`${done}/${total}`, "lições"],
                    [`${e.totalXp}`, "XP"],
                    [`${due}`, due === 1 ? "revisão" : "revisões"],
                  ].map(([n, label]) => (
                    <div key={label} className="rounded-2xl bg-surface-2 px-2 py-3">
                      <dt className="sr-only">{label}</dt>
                      <dd className="font-display text-lg font-extrabold tabular-nums">{n}</dd>
                      <dd className="text-xs text-muted" aria-hidden>
                        {label}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">Ao começar um idioma novo, você pode fazer o teste de nivelamento na trilha para pular o que já sabe.</p>
    </div>
  );
}
