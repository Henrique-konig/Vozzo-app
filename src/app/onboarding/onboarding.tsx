"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Volume2 } from "lucide-react";
import { Logo } from "@/components/logo";
import { SayWord } from "@/components/say-word";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GOALS, TRACK_LABELS } from "@/lib/tracks";
import { COURSES, type CourseId } from "@/lib/courses";
import { completeOnboardingAction } from "@/server/actions/settings";

type Track = keyof typeof TRACK_LABELS;
const SAMPLE: Record<string, string> = { en: "Hello! Nice to meet you.", de: "Hallo! Schön, dich kennenzulernen." };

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

  const skipAccent = accents.length < 2;
  const steps = skipAccent ? 4 : 5;
  const shown = skipAccent && step === 4 ? 3 : step; // position in the visible steps
  const choice = (active: boolean) =>
    cn("rounded-xl border-2 p-4 text-left font-semibold transition-colors", active ? "border-brand bg-brand-soft" : "border-border bg-surface hover:bg-surface-2");

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 py-8">
      <div className="flex items-center justify-between gap-4">
        <Logo />
        <span className="text-sm font-semibold text-muted tabular-nums">
          {shown + 1} de {steps}
        </span>
      </div>
      <div className="mt-4 flex gap-1.5" aria-hidden>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i <= shown ? "bg-brand" : "bg-surface-2")} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.section key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="mt-8 flex-1">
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
              <p className="mt-2 text-muted">Toque no alto-falante para ouvir um exemplo com a voz do seu aparelho.</p>
              <div className="mt-6 grid gap-3">
                {accents.map(([a, label]) => (
                  <div key={a} className="flex items-stretch gap-2">
                    <button type="button" className={cn(choice(accent === a), "flex-1")} aria-pressed={accent === a} onClick={() => setAccent(a)}>
                      {label}
                    </button>
                    <SayWord word={SAMPLE[course.lang] ?? SAMPLE.en} accent={a} label={`exemplo ${label}`} className="grid w-14 place-items-center rounded-xl border-2 border-border bg-surface text-muted hover:text-brand">
                      <Volume2 className="size-5" aria-hidden />
                    </SayWord>
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <h1 className="text-3xl font-bold">Você já sabe um pouco de {course.name.toLowerCase()}?</h1>
              <p className="mt-2 text-muted">Um teste rápido (até 25 perguntas) acha o seu nível e libera o que você já sabe. Ou comece do zero.</p>
              <ul className="mt-6 flex flex-wrap gap-2 text-sm font-semibold" aria-label="Suas escolhas">
                <li className="rounded-full bg-surface-2 px-3 py-1.5">
                  <span aria-hidden>{course.flag}</span> {course.name}
                </li>
                <li className="rounded-full bg-surface-2 px-3 py-1.5">{goal ? TRACK_LABELS[goal] : "Objetivo geral"}</li>
                <li className="rounded-full bg-surface-2 px-3 py-1.5">Meta: {GOALS.find((g) => g.xp === xp)?.label ?? `${xp} XP`}</li>
                {!skipAccent && <li className="rounded-full bg-surface-2 px-3 py-1.5">{course.accents[accent as keyof typeof course.accents]}</li>}
              </ul>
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
      {step === 4 && (
        <Button variant="ghost" className="self-start" disabled={pending} onClick={() => setStep(skipAccent ? 2 : 3)}>
          Voltar
        </Button>
      )}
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
