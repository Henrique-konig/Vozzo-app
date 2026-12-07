"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pronunciationAction } from "@/server/actions/practice";
import type { WordScore } from "@/server/domain/pronunciation";

// Web Speech API is not in TS's DOM lib yet.
type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type RecognitionCtor = new () => Recognition;
const getCtor = (): RecognitionCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const noop = () => () => {};

type Sentence = { itemId?: string; text: string; translation: string };

export function SpeakPractice({ sentences, accent }: { sentences: Sentence[]; accent: string }) {
  const supported = useSyncExternalStore(noop, () => !!getCtor(), () => true);
  const [i, setI] = useState(0);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<{ heard: string; overall: number; words: WordScore[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const s = sentences[i];

  function listen() {
    const Ctor = getCtor();
    if (!Ctor) return;
    setError(null);
    setResult(null);
    const r = new Ctor();
    r.lang = accent;
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = async (e) => {
      const heard = e.results[0]?.[0]?.transcript ?? "";
      const res = await pronunciationAction({ text: s.text, heard, accent, itemId: s.itemId });
      if (res.ok) setResult({ heard, ...res.data });
      else setError(res.error);
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Permita o uso do microfone para praticar." : "Não consegui ouvir. Tente de novo.");
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  if (!s) return <p className="text-muted">Complete uma lição para liberar frases de pronúncia.</p>;
  if (!supported) return <p className="rounded-xl bg-surface-2 p-4">Seu navegador não tem reconhecimento de voz. Use o Chrome ou o Edge (no Android ou no computador) para esta prática.</p>;

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-2xl border-2 border-border p-5">
        <p lang="en" className="font-display text-2xl font-bold">
          {result
            ? result.words.map((w, k) => (
                <span key={k} className={cn(w.status === "ok" && "text-success", w.status === "close" && "text-fire", w.status === "miss" && "text-danger underline decoration-wavy")}>
                  {w.word}{" "}
                </span>
              ))
            : s.text}
        </p>
        {s.translation && <p className="text-muted">{s.translation}</p>}
        <AudioButton text={s.text} accent={accent} />
      </div>
      <Button size="lg" variant={listening ? "danger" : "primary"} onClick={listening ? () => rec.current?.stop() : listen}>
        {listening ? <Square className="size-5" /> : <Mic className="size-5" />}
        {listening ? "Parar" : "Falar"}
      </Button>
      <div role="status" aria-live="polite">
        {result && (
          <p className="text-lg">
            <strong className="font-display text-3xl">{Math.round(result.overall * 100)}%</strong> · entendi: <q lang="en">{result.heard || "…"}</q>
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
      <p className="text-xs text-muted">
        <span className="text-success">verde</span> = certo · <span className="text-fire">laranja</span> = quase · <span className="text-danger">vermelho</span> = não reconhecido. O reconhecimento é feito pelo navegador (no Chrome, o áudio passa pelos servidores do Google).
      </p>
      <div className="flex justify-between">
        <Button variant="outline" disabled={i === 0} onClick={() => { setI(i - 1); setResult(null); }}>
          Anterior
        </Button>
        <span className="self-center text-sm text-muted tabular-nums">{i + 1}/{sentences.length}</span>
        <Button variant="outline" disabled={i >= sentences.length - 1} onClick={() => { setI(i + 1); setResult(null); }}>
          Próxima
        </Button>
      </div>
    </div>
  );
}
