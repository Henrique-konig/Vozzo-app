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
      router.push(`/exam/${r.data.id}`);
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

  if (error)
    return (
      <div className="mx-auto grid max-w-md gap-4 py-20 text-center">
        <p className="text-xl font-bold">{error}</p>
        <Button onClick={() => router.push("/exam")}>Voltar</Button>
      </div>
    );
  const current = list[i];
  const offlineNote = offline && <p role="status" className="rounded-xl bg-fire/10 p-3 text-center font-semibold">Sem conexão. Sua resposta vai ser enviada assim que a internet voltar.</p>;
  if (!current) return <div className="grid gap-4 py-20 text-center text-muted">{busy ? "Calculando seu resultado…" : "Preparando a prova…"}{offlineNote}</div>;

  const submit = async () => {
    if (!answer || !examId) return;
    setBusy(true);
    const r = await answerExamAction({ examId, exerciseId: current.id, answer });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAnswer(null);
    if (i + 1 < list.length) setI(i + 1);
    else finish(examId);
  };
  const answered = total - list.length + i;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <div className="flex items-center gap-4 py-5">
        <Button variant="ghost" size="icon" aria-label="Sair (a prova continua contando)" onClick={() => router.push("/exam")}>
          <X className="size-6" />
        </Button>
        <Progress value={(answered / total) * 100} className="h-4" />
        <span
          className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${left < 120_000 ? "text-danger" : ""}`}
          role="timer"
          aria-label="Tempo restante"
        >
          <Timer className="size-5" /> {mm}:{ss}
        </span>
      </div>
      <motion.section
        key={current.id}
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 py-4"
        data-state="open"
        data-exercise={current.id}
      >
        <h1 className="mb-6 text-lg font-bold text-muted">
          {titleFor(current.type, accent)} · {answered + 1}/{total}
        </h1>
        <ExerciseView exercise={current} value={answer} onChange={setAnswer} locked={busy} accent={accent} />
      </motion.section>
      <div className="-mx-5 grid gap-3 border-t-2 border-border px-5 py-5">
        {offlineNote}
        <Button className="w-full" size="lg" disabled={!answer || busy} onClick={submit}>
          Responder
        </Button>
      </div>
    </div>
  );
}

/** Adaptive placement test (onboarding). */
export function PlacementPlayer({ accent }: { accent: string }) {
  const router = useRouter();
  const [ex, setEx] = useState<PublicExercise | null>(null);
  const [index, setIndex] = useState(1);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const step = useCallback(async (last?: { exerciseId: string; answer: Answer }) => {
    setBusy(true);
    const r = await placementAction(last);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.data.done) return setLevel(r.data.level);
    setEx(r.data.exercise);
    setIndex(r.data.index);
    setAnswer(null);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    step();
  }, [step]);

  if (error) return <p className="py-20 text-center text-danger">{error}</p>;
  if (level)
    return (
      <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5 text-center">
        <p className="text-muted">Seu nível estimado</p>
        <p className="font-display text-7xl font-extrabold text-brand">{level}</p>
        <p>{level === "A1" ? "Vamos construir uma base sólida desde o começo." : "Você vai começar no conteúdo do seu nível."}</p>
        <Button size="lg" onClick={() => router.push("/learn")}>
          Ir para a trilha
        </Button>
      </div>
    );
  if (!ex) return <p className="py-20 text-center text-muted">Preparando…</p>;
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      <p className="py-5 text-sm font-semibold text-muted">Teste de nivelamento · pergunta {index} (até 25)</p>
      <section key={ex.id} className="flex-1" data-state="open" data-exercise={ex.id}>
        <h1 className="mb-6 text-lg font-bold text-muted">{titleFor(ex.type, accent)}</h1>
        <ExerciseView exercise={ex} value={answer} onChange={setAnswer} locked={busy} accent={accent} />
      </section>
      <div className="grid gap-2 py-5">
        <Button size="lg" disabled={!answer || busy} onClick={() => step({ exerciseId: ex.id, answer: answer! })}>
          Responder
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => step({ exerciseId: ex.id, answer: { text: "" } })}>
          Não sei
        </Button>
      </div>
    </div>
  );
}
