"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, RotateCcw, X, XCircle } from "lucide-react";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { cn } from "@/lib/utils";
import { Md } from "@/lib/md";
import { fx } from "@/lib/sound";
import { completeLessonAction, lookupWordAction, startDailyAction, startLessonAction, startReviewAction, submitAnswerAction, swapExerciseAction } from "@/server/actions/lesson";
import { GlossContext, type GlossResult } from "./tap-text";
import { PullEasier } from "./pull-easier";
import { ReportProblem } from "./report-problem";
import { ExerciseView } from "./exercises";
import { Celebration, type Summary } from "./celebration";
import { titleFor, type Answer, type PublicExercise } from "./types";

type Start = { kind: "lesson"; lessonId: string } | { kind: "daily"; minutes: 5 | 10 | 15 } | { kind: "review"; mistakes?: boolean };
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

export function LessonPlayer({ start, accent, backTo = "/learn" }: { start: Start; accent: string; backTo?: string }) {
  const router = useRouter();
  const noun = start.kind === "review" ? "Revisão" : "Lição";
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
  const [swapNote, setSwapNote] = useState<string | null>(null);
  const shownAt = useRef(0);
  const exitRef = useRef<HTMLDialogElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const r = await (start.kind === "lesson" ? startLessonAction(start.lessonId) : start.kind === "daily" ? startDailyAction(start.minutes) : startReviewAction(start.mistakes ? "mistakes" : undefined));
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
      fx("wrong");
      setCombo(0);
      setQueue((q) => [...q, current]); // D8: wrong ones come back at the end, never block
    } else {
      fx("correct", { combo: combo + 1 });
      setSolved((s) => s + 1);
      setCombo((c) => c + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, current, answer, busy, feedback, combo]);

  const swapping = useRef(false);
  const swap = useCallback(async () => {
    if (!attemptId || !current || busy || feedback || swapping.current) return;
    swapping.current = true;
    setBusy(true);
    setSwapNote(null);
    const r = await swapExerciseAction({ attemptId, exerciseId: current.id });
    swapping.current = false;
    setBusy(false);
    if (!r.ok) return setSwapNote(r.error);
    fx("tap");
    setAnswer(null);
    setQueue((q) => q.map((e, i) => (i === pos ? r.data : e)));
    setSwapNote("Trocamos por uma mais fácil. A outra volta na sua revisão.");
    shownAt.current = performance.now();
  }, [attemptId, current, busy, feedback, pos]);

  const next = useCallback(async () => {
    if (!feedback) return;
    setFeedback(null);
    setAnswer(null);
    setSwapNote(null);
    if (pos + 1 < queue.length) {
      setPos(pos + 1);
      shownAt.current = performance.now();
      return;
    }
    setBusy(true);
    const r = await completeLessonAction(attemptId!);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setSummary(r.data);
    router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, pos, queue.length, attemptId]);

  const glossLookup = useCallback(
    async (word: string, side: "target" | "pt"): Promise<GlossResult> => {
      if (!attemptId || !current) return { error: "Lição ainda carregando" };
      const r = await lookupWordAction({ attemptId, exerciseId: current.id, word, side });
      return r.ok ? r.data : { error: r.error };
    },
    [attemptId, current],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey) return;
      if (document.querySelector("dialog[open]")) return; // typing in "Reportar problema"
      if (e.target instanceof Element && e.target.closest("[data-gloss]")) return; // Enter on a word opens its translation
      e.preventDefault();
      if (feedback) next();
      else check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feedback, next, check]);

  if (summary) return <Celebration summary={summary} backTo={backTo} noun={noun} />;
  if (error && !queue.length)
    return (
      <div className="mx-auto grid max-w-md gap-4 py-20 text-center">
        <p className="text-xl font-bold">{error}</p>
        <Button onClick={() => router.push(backTo)}>Voltar</Button>
      </div>
    );
  if (!current)
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5" aria-busy="true">
        <div className="flex items-center gap-4 py-5">
          <span className="size-10 rounded-xl bg-surface-2" />
          <span className="h-4 flex-1 animate-pulse rounded-full bg-surface-2" />
        </div>
        <div className="grid flex-1 content-start gap-4 py-4">
          <span className="h-5 w-48 animate-pulse rounded-full bg-surface-2" />
          <span className="h-24 animate-pulse rounded-3xl bg-surface-2" />
          <span className="h-14 animate-pulse rounded-2xl bg-surface-2" />
          <span className="h-14 animate-pulse rounded-2xl bg-surface-2" />
          <p className="text-center text-sm text-muted">Preparando sua {noun.toLowerCase()}…</p>
        </div>
      </div>
    );
  // Wrong answers return at the end of the queue (past the first `total` slots).
  const isRetry = pos >= total;
  const leave = () => (solved > 0 || feedback ? exitRef.current?.showModal() : router.push(backTo));

  const ok = feedback && feedback.result !== "wrong";
  // A soft tick when tapping an option or a word; typed answers stay silent.
  const pick = (a: Answer | null) => {
    if (!TYPED.has(current.type)) fx("tap");
    setAnswer(a);
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <div className="flex items-center gap-4 py-5">
        <Button variant="ghost" size="icon" aria-label={`Sair da ${noun.toLowerCase()}`} onClick={leave}>
          <X className="size-6" />
        </Button>
        <Progress
          value={(solved / total) * 100}
          className="h-4"
          barClassName={cn("transition-[width,background-color,box-shadow] duration-500", combo >= 3 ? "bg-gradient-to-r from-fire to-fire-2 shadow-[0_0_14px_var(--fire)]" : "bg-success")}
        />
        <span className="shrink-0 text-sm font-bold text-muted tabular-nums" aria-label={`${solved} de ${total} exercícios`}>
          {solved}/{total}
        </span>
        {combo >= 3 && (
          <motion.span key={combo} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="font-display font-extrabold text-fire" aria-label={`${combo} acertos seguidos`}>
            ×{combo}
          </motion.span>
        )}
      </div>
      <AnimatePresence>
        {feedback && ok && MILESTONES[combo] && (
          <motion.p
            key={`m-${combo}`}
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="pointer-events-none fixed inset-x-0 top-20 z-20 mx-auto w-fit rounded-full bg-gradient-to-r from-fire to-fire-2 px-5 py-2 font-display text-lg font-extrabold text-white shadow-[0_10px_30px_-8px_var(--fire)]"
          >
            🔥 {MILESTONES[combo]}
          </motion.p>
        )}
      </AnimatePresence>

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
          {isRetry && (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-fire/15 px-3 py-1 text-sm font-semibold text-fire">
              <RotateCcw className="size-4" aria-hidden /> De novo: este você errou antes
            </p>
          )}
          <h1 className={cn("text-lg font-bold text-muted", !isRetry && current.canSwap ? "mb-3" : "mb-6")}>{titleFor(current.type, accent)}</h1>
          {!isRetry && current.canSwap && (
            <div className={cn("relative z-10", feedback && "invisible")} aria-hidden={!!feedback}>
              <PullEasier onPull={swap} busy={busy || !!feedback} />
            </div>
          )}
          {swapNote && (
            <p role="status" className="mb-4 animate-rise text-sm font-semibold text-muted">
              {swapNote}
            </p>
          )}
          <GlossContext value={glossLookup}>
            <ExerciseView exercise={current} value={answer} onChange={pick} locked={!!feedback} accent={accent} />
          </GlossContext>
        </motion.section>
      </AnimatePresence>

      {error && <p className="text-center text-danger">{error}</p>}
      <p role="status" aria-live="polite" className={offline ? "rounded-xl bg-fire/10 p-3 text-center font-semibold" : "sr-only"}>
        {offline ? "Sem conexão. Sua resposta vai ser enviada assim que a internet voltar." : ""}
      </p>

      <div className={cn("sticky bottom-0 z-10 -mx-5 mt-4 border-t-2 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-colors", feedback ? (ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border bg-bg")}>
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
            <div className="mt-1">
              <ReportProblem key={`${current.id}-${pos}`} exerciseId={current.id} answer={answer} hasAudio={!!(current.audioUrl || current.ttsText)} />
            </div>
          </motion.div>
        )}
        <Button className="w-full" size="lg" variant={feedback ? (ok ? "success" : "danger") : "primary"} disabled={busy || (!feedback && !answer)} onClick={feedback ? next : check}>
          {busy ? "…" : feedback ? "Continuar" : "Verificar"}
        </Button>
      </div>

      <dialog
        ref={exitRef}
        aria-labelledby="exit-title"
        onClick={(e) => e.target === exitRef.current && exitRef.current?.close()}
        className="more-sheet mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/50 md:m-auto md:max-w-md md:rounded-3xl"
      >
        <div className="grid gap-4 px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center md:p-8">
          <h2 id="exit-title" className="text-2xl font-bold">
            Sair da {noun.toLowerCase()}?
          </h2>
          <p className="text-muted">
            Faltam {Math.max(0, total - solved)} de {total}. O XP só conta se você terminar; as palavras que você já respondeu continuam na sua revisão.
          </p>
          <Button size="lg" onClick={() => exitRef.current?.close()} autoFocus>
            Continuar a {noun.toLowerCase()}
          </Button>
          <Button variant="ghost" className="text-danger" onClick={() => router.push(backTo)}>
            Sair mesmo assim
          </Button>
        </div>
      </dialog>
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
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const far = i % 2 ? 22 : 34;
        return (
          <motion.span
            key={i}
            className={cn("absolute left-1/2 top-1/2 size-1.5 rounded-full", ["bg-success", "bg-brand", "bg-fire"][i % 3])}
            initial={{ x: "-50%", y: "-50%", opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * far, y: Math.sin(a) * far, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        );
      })}
    </span>
  );
}

const TYPED = new Set(["TRANSLATE_TYPE", "LISTEN_TYPE"]);
const MILESTONES: Record<number, string> = { 3: "3 seguidas!", 5: "5 seguidas! Em chamas", 10: "10 seguidas! Imparável", 15: "15 seguidas! Lendário" };

const PRAISES = ["Mandou bem!", "Isso aí!", "Perfeito!", "Boa!", "Excelente!"];
const pickPraise = () => PRAISES[Math.floor(Math.random() * PRAISES.length)];
