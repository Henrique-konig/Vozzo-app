import type { Metadata } from "next";
import { COURSE_IDS, COURSES } from "@/lib/courses";
import { content } from "@/server/content";
import { getViewer } from "@/server/services/user";
import { CourseButton } from "./course-button";

export const metadata: Metadata = { title: "Idiomas" };

export default async function CoursesPage() {
  const v = await getViewer();
  const available = COURSE_IDS.filter((c) => content.courses[c]);
  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Idiomas</h1>
        <p className="text-muted">Troque quando quiser. Cada idioma guarda o seu nível, XP e revisões.</p>
      </header>
      <ul className="grid gap-4">
        {available.map((id) => {
          const c = COURSES[id];
          const e = v.user.enrollments.find((x) => x.courseId === id);
          const units = content.courses[id].unitIds.length;
          return (
            <li key={id} className="flex items-center gap-4 rounded-2xl border-2 border-border bg-surface p-5 shadow-card">
              <span aria-hidden className="text-5xl">{c.flag}</span>
              <div className="flex-1">
                <h2 className="text-xl font-bold">{c.name}</h2>
                <p className="text-sm text-muted">
                  {e ? `Nível ${e.estimatedLevel} · ${e.totalXp} XP` : `${units} unidades · ainda não começou`}
                </p>
              </div>
              <CourseButton courseId={id} name={c.name} active={v.courseId === id} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
