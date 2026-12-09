"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { motion } from "motion/react";
import { Timer, X } from "lucide-react";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { answerExamAction, finishExamAction, placementAction, startExamAction } from "@/server/actions/exam";
import { ExerciseView } from "./exercises";
import { titleFor, type Answer, type PublicExercise } from "./types";

import { EXAM_MINUTES } from "@/lib/exam";
import { LEVEL_NAMES } from "@/lib/levels";
import { fx } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Weekly exam: no hints, no feedback, no retries, visible timer. */
export function ExamPlayer({ accent }: { accent: string }) {
  const router = useRouter();
  const [examId, setExamId] = useState<string | null>(null);
  const [list, setList] = useState<PublicExercise[]>([]);
  const [total, setTotal] = useState(0);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const offline = useOffline();
  const started = useRef(false);

  const finish = useCallback(
    async (id: string) => {
      setBusy(true);
      const r = await finishExamAction(id);
      if (!r.ok) return setError(r.error);
      router.push(`/exam/${r.data.id}?fim=1`);
    },
    [router],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startExamAction().then((r) => {
      if (!r.ok) return setError(r.error);
      setExamId(r.data.examId);
      setList(r.data.exercises);
      setTotal(r.data.total);
      setDeadline(new Date(r.data.startedAt).getTime() + EXAM_MINUTES * 60_000);
      setNow(Date.now());
    });
  }, []);

  const finishing = useRef(false);
  useEffect(() => {
    if (!deadline || !examId) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= deadline && !finishing.current) {
        finishing.current = true; // time is up: unanswered questions count as wrong
        finish(examId);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, examId, finish]);

  const left = Math.max(0, deadline - now);
  const exitRef = useRef<HTMLDialogElement>(null);
  const [confirmHand, setConfirmHand] = useState(false);
  const current = list[i];

  const submit = useCallback(async () => {
    if (!answer || !examId || !current || busy) return;
    setBusy(true);
    const r = await answerExamAction({ examId, exerciseId: current.id, answer });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAnswer(null);
    if (i + 1 < list.length) setI(i + 1);
    else finish(examId);
  }, [answer, examId, current, busy, i, list.length, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey || exitRef.current?.open) return;
      e.preventDefault();
      submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit]);

  if (error)
    return (
      <div className="mx-auto grid min-h-dvh max-w-md content-center gap-4 px-5 text-center">
        <p className="text-xl font-bold">{error}</p>
        <Button onClick={() => router.push("/exam")}>Voltar</Button>
      </div>
    );
  const offlineNote = offline && <p role="status" className="rounded-xl bg-fire/10 p-3 text-center font-semibold">Sem conexão. Sua resposta vai ser enviada assim que a internet voltar.</p>;
  if (!current)
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5" aria-busy="true">
        <div className="flex items-center gap-4 py-5">
          <span className="size-10 rounded-xl bg-surface-2" />
          <span className="h-4 flex-1 animate-pulse rounded-full bg-surface-2" />
          <span className="h-6 w-16 animate-pulse rounded-full bg-surface-2" />
        </div>
        <div className="grid flex-1 content-start gap-4 py-4">
          <span className="h-5 w-48 animate-pulse rounded-full bg-surface-2" />
          <span className="h-24 animate-pulse rounded-3xl bg-surface-2" />
          <span className="h-14 animate-pulse rounded-2xl bg-surface-2" />
          <p className="text-center text-sm text-muted">{busy ? "Calculando seu resultado…" : "Preparando a prova…"}</p>
          {offlineNote}
        </div>
      </div>
    );

  const answered = total - list.length + i;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const low = left < 120_000;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <div className="flex items-center gap-4 py-5">
        <Button variant="ghost" size="icon" aria-label="Sair da prova" onClick={() => exitRef.current?.showModal()}>
          <X className="size-6" />
        </Button>
        <Progress value={(answered / total) * 100} className="h-4" />
        <span
          className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono font-bold tabular-nums", low && "animate-pulse bg-danger/10 text-danger")}
          role="timer"
          aria-label={`Tempo restante: ${mm} minutos e ${ss} segundos`}
        >
          <Timer className="size-5" aria-hidden /> {mm}:{ss}
        </span>
      </div>
      <motion.section key={current.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="flex-1 py-4" data-state="open" data-exercise={current.id}>
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">
          Questão {answered + 1} de {total}
        </p>
        <h1 className="mb-6 text-lg font-bold text-muted">{titleFor(current.type, accent)}</h1>
        <ExerciseView exercise={current} value={answer} onChange={setAnswer} locked={busy} accent={accent} />
      </motion.section>
      <div className="sticky bottom-0 -mx-5 grid gap-3 border-t-2 border-border bg-bg px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {offlineNote}
        <p className="text-center text-xs text-muted">Sem dicas nem correção agora. Você vê tudo no resultado.</p>
        <Button className="w-full" size="lg" disabled={!answer || busy} onClick={submit}>
          Responder
        </Button>
      </div>

      <dialog
        ref={exitRef}
        aria-labelledby="exam-exit-title"
        onClick={(e) => e.target === exitRef.current && exitRef.current?.close()}
        onClose={() => setConfirmHand(false)}
        className="more-sheet mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/50 md:m-auto md:max-w-md md:rounded-3xl"
      >
        <div className="grid gap-4 px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center md:p-8">
          <h2 id="exam-exit-title" className="text-2xl font-bold">
            Sair da prova?
          </h2>
          <p className="text-muted">
            O relógio não para: restam {mm}:{ss}. Você pode voltar e continuar de onde parou. Se o tempo acabar, as {total - answered} questões sem resposta contam como erradas.
          </p>
          <Button size="lg" onClick={() => exitRef.current?.close()} autoFocus>
            Continuar a prova
          </Button>
          {/* One exam per week: handing in takes a second tap. */}
          <Button
            variant="outline"
            className={cn(confirmHand && "border-danger text-danger")}
            disabled={busy}
            onClick={() => {
              if (!confirmHand) return setConfirmHand(true);
              exitRef.current?.close();
              if (examId) finish(examId);
            }}
          >
            {confirmHand ? "Toque de novo para entregar" : "Entregar agora"}
          </Button>
          <Button variant="ghost" className="text-danger" onClick={() => router.push("/exam")}>
            Sair e voltar depois
          </Button>
        </div>
      </dialog>
    </div>
  );
}

const LEVELS = Object.keys(LEVEL_NAMES);

function Ladder({ at, reached }: { at: string; reached?: boolean }) {
  const idx = LEVELS.indexOf(at);
  return (
    <ol className="flex gap-1.5" aria-label="Níveis">
      {LEVELS.map((l, k) => (
        <li
          key={l}
          aria-current={k === idx ? "step" : undefined}
          className={cn(
            "flex-1 rounded-full py-1 text-center font-display text-xs font-extrabold",
            k === idx ? "bg-brand text-white" : k < idx || (reached && k <= idx) ? "bg-brand/20 text-brand" : "bg-surface-2 text-muted",
          )}
        >
          {l}
        </li>
      ))}
    </ol>
  );
}

type Step = { level: string; index: number; perLevel: number; pass: number };

/** Adaptive placement test (onboarding). */
export function PlacementPlayer({ accent }: { accent: string }) {
  const router = useRouter();
  const [ex, setEx] = useState<PublicExercise | null>(null);
  const [info, setInfo] = useState<Step | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [result, setResult] = useState<{ level: string; answered: number; correct: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef<{ exerciseId: string; answer: Answer } | undefined>(undefined);
  const started = useRef(false);

  const step = useCallback(async (last?: { exerciseId: string; answer: Answer }) => {
    setBusy(true);
    setError(null);
    pending.current = last;
    const r = await placementAction(last);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.data.done) {
      fx(r.data.level === "A1" ? "finish" : "levelUp");
      return setResult(r.data);
    }
    setEx(r.data.exercise);
    setInfo(r.data);
    setAnswer(null);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    step();
  }, [step]);

  if (result)
    return (
      <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5 py-8 text-center">
        <p className="text-muted">Seu nível estimado</p>
        <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-8xl font-extrabold text-brand">
          {result.level}
        </motion.p>
        <p className="-mt-4 text-lg font-bold">{LEVEL_NAMES[result.level]}</p>
        <Ladder at={result.level} reached />
        <p className="text-sm text-muted">
          {result.correct} de {result.answered} acertos.{" "}
          {result.level === "A1"
            ? "Vamos construir uma base sólida desde o começo."
            : `As lições até o ${result.level} já estão abertas. Os níveis abaixo continuam livres para revisar.`}
        </p>
        <p className="text-sm text-muted">A prova semanal ajusta seu nível conforme você avança.</p>
        <Button size="lg" onClick={() => router.push("/learn")}>
          Ir para a trilha
        </Button>
      </div>
    );

  if (error)
    return (
      <div className="mx-auto grid min-h-dvh max-w-md content-center gap-4 px-5 text-center">
        <p className="text-xl font-bold">{error}</p>
        <Button onClick={() => step(pending.current)}>Tentar de novo</Button>
        <Button variant="ghost" onClick={() => router.push("/learn")}>
          Voltar
        </Button>
      </div>
    );

  if (!ex || !info)
    return (
      <div className="mx-auto grid max-w-2xl gap-4 px-5 py-20" aria-busy>
        <p className="text-center text-muted">Preparando o teste…</p>
        <div className="h-6 w-1/2 animate-pulse rounded-full bg-surface-2" />
        <div className="h-40 animate-pulse rounded-3xl bg-surface-2" />
      </div>
    );

  const k = ((info.index - 1) % info.perLevel) + 1;
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <div className="grid gap-3 py-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Sair (dá para continuar depois)" onClick={() => router.push("/learn")}>
            <X className="size-6" />
          </Button>
          <p className="flex-1 text-sm font-semibold text-muted">Teste de nivelamento · pergunta {info.index}</p>
        </div>
        <Ladder at={info.level} />
        <p className="text-xs text-muted">
          Pergunta {k} de {info.perLevel} do {info.level}. Acerte {info.pass} para subir de nível.
        </p>
      </div>
      <motion.section key={ex.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="flex-1 py-4" data-state="open" data-exercise={ex.id}>
        <h1 className="mb-6 text-lg font-bold text-muted">{titleFor(ex.type, accent)}</h1>
        <ExerciseView exercise={ex} value={answer} onChange={setAnswer} locked={busy} accent={accent} />
      </motion.section>
      <div className="sticky bottom-0 -mx-5 grid gap-2 border-t-2 border-border bg-bg px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Button size="lg" disabled={!answer || busy} onClick={() => answer && step({ exerciseId: ex.id, answer })}>
          Responder
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => step({ exerciseId: ex.id, answer: { text: "" } })}>
          Não sei
        </Button>
      </div>
    </div>
  );
}
