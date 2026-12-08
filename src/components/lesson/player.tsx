"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { cn } from "@/lib/utils";
import { Md } from "@/lib/md";
import { sounds } from "@/lib/sound";
import { completeLessonAction, startDailyAction, startLessonAction, startReviewAction, submitAnswerAction } from "@/server/actions/lesson";
import { ExerciseView } from "./exercises";
import { Celebration, type Summary } from "./celebration";
import { titleFor, type Answer, type PublicExercise } from "./types";

type Start = { kind: "lesson"; lessonId: string } | { kind: "daily"; minutes: 5 | 10 | 15 } | { kind: "review" };
type Feedback = {
  result: "correct" | "almost" | "wrong";
  correctAnswer: string;
  note?: "accent" | "typo" | "case";
  highlight?: { word: string; status: string }[];
  near?: "missing" | "extra" | "swapped";
  alternative?: string;
  explanation?: string;
  commonError?: { title: string; explanation: string };
};

export function LessonPlayer({ start, accent, soundOn }: { start: Start; accent: string; soundOn: boolean }) {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [queue, setQueue] = useState<PublicExercise[]>([]);
  const [total, setTotal] = useState(0);
  const [solved, setSolved] = useState(0);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offline = useOffline();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [combo, setCombo] = useState(0);
  const shownAt = useRef(0);
  const started = useRef(false);
  const play = (s: keyof typeof sounds) => soundOn && sounds[s]();

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const r = await (start.kind === "lesson" ? startLessonAction(start.lessonId) : start.kind === "daily" ? startDailyAction(start.minutes) : startReviewAction());
      if (!r.ok) return setError(r.error);
      setAttemptId(r.data.attemptId);
      setQueue(r.data.exercises);
      setTotal(r.data.exercises.length);
      shownAt.current = performance.now();
    })();
  }, [start]);

  const current = queue[pos];

  const check = useCallback(async () => {
    if (!attemptId || !current || !answer || busy || feedback) return;
    setBusy(true);
    const timeMs = performance.now() - shownAt.current;
    const r = await submitAnswerAction({ attemptId, exerciseId: current.id, answer, timeMs });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setFeedback(r.data);
    if (r.data.result === "wrong") {
      play("wrong");
      setCombo(0);
      setQueue((q) => [...q, current]); // D8: wrong ones come back at the end, never block
    } else {
      play("correct");
      setSolved((s) => s + 1);
      setCombo((c) => c + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, current, answer, busy, feedback]);

  const next = useCallback(async () => {
    if (!feedback) return;
    setFeedback(null);
    setAnswer(null);
    if (pos + 1 < queue.length) {
      setPos(pos + 1);
      shownAt.current = performance.now();
      return;
    }
    setBusy(true);
    const r = await completeLessonAction(attemptId!);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    play("finish");
    setSummary(r.data);
    router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, pos, queue.length, attemptId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey) return;
      e.preventDefault();
      if (feedback) next();
      else check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feedback, next, check]);

  if (summary) return <Celebration summary={summary} />;
  if (error && !queue.length)
    return (
      <div className="mx-auto grid max-w-md gap-4 py-20 text-center">
        <p className="text-xl font-bold">{error}</p>
        <Button onClick={() => router.push("/learn")}>Voltar</Button>
      </div>
    );
  if (!current) return <div className="mx-auto max-w-xl animate-pulse py-20 text-center text-muted">Preparando sua lição…</div>;

  const ok = feedback && feedback.result !== "wrong";
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <div className="flex items-center gap-4 py-5">
        <Button variant="ghost" size="icon" aria-label="Sair da lição" onClick={() => (confirm("Sair da lição? O progresso desta lição será perdido.") ? router.push("/learn") : null)}>
          <X className="size-6" />
        </Button>
        <Progress value={(solved / total) * 100} className="h-4" barClassName="bg-success" />
        {combo >= 3 && (
          <motion.span key={combo} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="font-display font-extrabold text-fire" aria-label={`${combo} acertos seguidos`}>
            ×{combo}
          </motion.span>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={`${current.id}-${pos}`}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className={cn("flex-1 py-4", feedback?.result === "wrong" && "animate-shake")}
          aria-live="polite"
          data-state={feedback ? "answered" : "open"}
          data-exercise={current.id}
        >
          <h1 className="mb-6 text-lg font-bold text-muted">{titleFor(current.type, accent)}</h1>
          <ExerciseView exercise={current} value={answer} onChange={setAnswer} locked={!!feedback} accent={accent} />
        </motion.section>
      </AnimatePresence>

      {error && <p className="text-center text-danger">{error}</p>}
      <p role="status" aria-live="polite" className={offline ? "rounded-xl bg-fire/10 p-3 text-center font-semibold" : "sr-only"}>
        {offline ? "Sem conexão. Sua resposta vai ser enviada assim que a internet voltar." : ""}
      </p>

      <div className={cn("-mx-5 mt-4 border-t-2 px-5 py-5 transition-colors", feedback ? (ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border")}>
        {feedback && (
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-4 grid gap-1" role="status">
            <p className={cn("flex items-center gap-2 text-xl font-bold", ok ? "text-success" : "text-danger")}>
              <motion.span className="relative" initial={{ scale: 0, rotate: ok ? -90 : 0 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
                {ok ? <CheckCircle2 className="size-7" /> : <XCircle className="size-7" />}
                {ok && <Burst />}
              </motion.span>
              {headline(feedback)}
            </p>
            {feedback.result !== "correct" && (
              <p className="text-lg font-semibold" lang={accent.slice(0, 2)}>
                {feedback.highlight
                  ? feedback.highlight.map((h, i) => (
                      <span key={i} className={cn(h.status === "wrong" ? "rounded bg-danger/20 px-0.5 underline decoration-danger decoration-2 underline-offset-4" : h.status !== "ok" && "rounded bg-warn/40 px-0.5")}>
                        {h.word}{" "}
                      </span>
                    ))
                  : feedback.correctAnswer}
              </p>
            )}
            {feedback.alternative && (
              <p className="text-sm text-muted">
                Outra forma de dizer: <span className="font-semibold text-fg" lang={accent.slice(0, 2)}>{feedback.alternative}</span>
              </p>
            )}
            {feedback.commonError && (
              <div className="mt-2 rounded-xl bg-surface p-3 text-sm">
                <p className="font-bold">🇧🇷 <Md text={feedback.commonError.title} /></p>
                <p className="text-muted"><Md text={feedback.commonError.explanation} /></p>
              </div>
            )}
            {feedback.explanation && !feedback.commonError && <p className="text-sm text-muted"><Md text={feedback.explanation} /></p>}
          </motion.div>
        )}
        <Button className="w-full" size="lg" variant={feedback ? (ok ? "success" : "danger") : "primary"} disabled={busy || (!feedback && !answer)} onClick={feedback ? next : check}>
          {busy ? "…" : feedback ? "Continuar" : "Verificar"}
        </Button>
      </div>
    </div>
  );
}

function headline(f: Feedback): string {
  if (f.result === "correct") return f.alternative ? "Correto! Essa também vale." : pickPraise();
  if (f.result === "almost") {
    if (f.note === "accent") return "Quase! Atenção ao acento.";
    if (f.note === "case") return "Quase! Em alemão, todo substantivo começa com letra maiúscula.";
    return "Quase! Cuidado com a digitação.";
  }
  if (f.near === "missing") return "Por pouco! Faltou uma palavra:";
  if (f.near === "extra") return "Por pouco! Sobrou uma palavra:";
  if (f.near === "swapped") return "Por pouco! Só uma palavra mudou:";
  return "Resposta correta:";
}

/** Eight dots flying out of the check icon; decorative only. */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 size-1.5 rounded-full bg-success"
            initial={{ x: "-50%", y: "-50%", opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * 26, y: Math.sin(a) * 26, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}

const PRAISES = ["Mandou bem!", "Isso aí!", "Perfeito!", "Boa!", "Excelente!"];
const pickPraise = () => PRAISES[Math.floor(Math.random() * PRAISES.length)];
