"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GOALS, TRACK_LABELS } from "@/lib/tracks";
import { COURSES, type CourseId } from "@/lib/courses";
import { completeOnboardingAction } from "@/server/actions/settings";

type Track = keyof typeof TRACK_LABELS;

export function Onboarding({ name, courses }: { name: string; courses: CourseId[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [courseId, setCourseId] = useState<CourseId>(courses[0]);
  const course = COURSES[courseId];
  const accents = Object.entries(course.accents);
  const [goal, setGoal] = useState<Track | null>(null);
  const [xp, setXp] = useState(30);
  const [accent, setAccent] = useState<string>(course.defaultAccent);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const finish = (next: "/placement" | "/learn") =>
    start(async () => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
      const r = await completeOnboardingAction({ courseId, goal, dailyXpGoal: xp, timezone, accent });
      if (!r.ok) return setError(r.error);
      router.push(next);
    });

  const choice = (active: boolean) =>
    cn("rounded-xl border-2 p-4 text-left font-semibold transition-colors", active ? "border-brand bg-brand-soft" : "border-border bg-surface hover:bg-surface-2");

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 py-8">
      <Logo />
      <AnimatePresence mode="wait">
        <motion.section key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="mt-10 flex-1">
          {step === 0 && (
            <>
              <h1 className="text-3xl font-bold">Oi, {name}! Que idioma você quer aprender?</h1>
              <p className="mt-2 text-muted">Dá para estudar outro depois. O progresso de cada um fica guardado.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {courses.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={cn(choice(courseId === c), "flex items-center gap-3 text-lg")}
                    aria-pressed={courseId === c}
                    onClick={() => {
                      setCourseId(c);
                      setAccent(COURSES[c].defaultAccent);
                    }}
                  >
                    <span aria-hidden className="text-3xl">{COURSES[c].flag}</span>
                    {COURSES[c].name}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <h1 className="text-3xl font-bold">Por que você quer aprender {course.name.toLowerCase()}?</h1>
              <p className="mt-2 text-muted">Vamos priorizar vocabulário e situações do seu objetivo.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {(Object.keys(TRACK_LABELS) as Track[]).map((t) => (
                  <button key={t} type="button" className={choice(goal === t)} aria-pressed={goal === t} onClick={() => setGoal(t)}>
                    {TRACK_LABELS[t]}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="text-3xl font-bold">Qual a sua meta diária?</h1>
              <p className="mt-2 text-muted">Dá para mudar depois. Constância vale mais que intensidade.</p>
              <div className="mt-6 grid gap-3">
                {GOALS.map((g) => (
                  <button key={g.xp} type="button" className={cn(choice(xp === g.xp), "flex justify-between")} aria-pressed={xp === g.xp} onClick={() => setXp(g.xp)}>
                    <span>{g.label}</span>
                    <span className="text-muted">
                      {g.xp} XP · {g.hint}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h1 className="text-3xl font-bold">Qual sotaque você quer ouvir?</h1>
              <div className="mt-6 grid gap-3">
                {accents.map(([a, label]) => (
                  <button key={a} type="button" className={choice(accent === a)} aria-pressed={accent === a} onClick={() => setAccent(a)}>
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <h1 className="text-3xl font-bold">Você já sabe um pouco de {course.name.toLowerCase()}?</h1>
              <p className="mt-2 text-muted">Um teste rápido (até 25 perguntas) acha o seu nível. Ou comece do zero.</p>
              <div className="mt-6 grid gap-3">
                <Button size="lg" disabled={pending} onClick={() => finish("/placement")}>
                  Fazer teste de nivelamento
                </Button>
                <Button size="lg" variant="outline" disabled={pending} onClick={() => finish("/learn")}>
                  Começar do zero
                </Button>
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>
      {error && <p className="mb-3 text-danger">{error}</p>}
      {step < 4 && (
        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              Voltar
            </Button>
          )}
          <Button className="flex-1" size="lg" onClick={() => setStep(step === 2 && accents.length < 2 ? 4 : step + 1)}>
            {step === 1 && !goal ? "Pular" : "Continuar"}
          </Button>
        </div>
      )}
    </main>
  );
}
