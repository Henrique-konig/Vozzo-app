"use client";
import { useRef, useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "../ui/button";
import { Textarea } from "../ui/input";
import { cn } from "@/lib/utils";
import { reportExerciseAction } from "@/server/actions/reports";
import type { Answer } from "./types";

const KINDS = [
  { id: "audio", label: "Áudio ruim ou errado" },
  { id: "answer", label: "Minha resposta estava certa" },
  { id: "other", label: "Outro problema" },
] as const;

/** "Reportar problema" after answering: goes to the admin's list so content gets fixed. */
export function ReportProblem({ exerciseId, answer, hasAudio }: { exerciseId: string; answer: Answer | null; hasAudio: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"] | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | string>("idle");
  const kinds = KINDS.filter((k) => hasAudio || k.id !== "audio");

  async function send() {
    if (!kind) return;
    setState("sending");
    const r = await reportExerciseAction({ exerciseId, kind, note: note.trim() || undefined, answer });
    setState(r.ok ? "sent" : r.error);
  }

  if (state === "sent") return <p className="text-sm font-semibold text-muted" role="status">Obrigado! Vamos conferir esse exercício.</p>;

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted underline-offset-4 hover:text-fg hover:underline">
        <Flag className="size-4" aria-hidden /> Reportar problema
      </button>
      <dialog
        ref={ref}
        aria-labelledby="report-title"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="more-sheet mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/50 md:m-auto md:max-w-md md:rounded-3xl"
      >
        <form method="dialog" onSubmit={(e) => e.preventDefault()} className="grid gap-4 px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-8">
          <h2 id="report-title" className="text-2xl font-bold">
            O que está errado?
          </h2>
          <div className="grid gap-2" role="radiogroup" aria-labelledby="report-title">
            {kinds.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={kind === k.id}
                onClick={() => setKind(k.id)}
                className={cn("rounded-2xl border-2 px-4 py-3 text-left font-semibold transition-colors", kind === k.id ? "border-brand bg-brand-soft" : "border-border hover:border-brand")}
              >
                {k.label}
              </button>
            ))}
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            Detalhes (opcional)
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="Ex.: o áudio diz outra palavra" />
          </label>
          {state !== "idle" && state !== "sending" && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {state}
            </p>
          )}
          <Button size="lg" disabled={!kind || state === "sending"} onClick={send}>
            {state === "sending" ? "Enviando…" : "Enviar"}
          </Button>
          <Button variant="ghost" onClick={() => ref.current?.close()}>
            Cancelar
          </Button>
        </form>
      </dialog>
    </>
  );
}
