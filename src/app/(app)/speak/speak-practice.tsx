"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pronunciationAction } from "@/server/actions/practice";
import type { WordScore } from "@/server/domain/pronunciation";

// Web Speech API is not in TS's DOM lib yet.
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;
const getCtor = (): RecognitionCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const noop = () => () => {};

type Sentence = { itemId?: string; text: string; translation: string };

/** Fallback without speech recognition (Firefox): record yourself and compare by ear. Audio never leaves the device. */
function RecordCompare({ sentence, accent }: { sentence: Sentence; accent: string }) {
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
        });
        setRec(null);
      };
      r.start();
      setRec(r);
    } catch {
      setError("Permita o uso do microfone para praticar.");
    }
  }

  return (
    <div className="grid gap-4">
      <p className="rounded-xl bg-surface-2 p-4 text-sm">
        Seu navegador não dá nota automática (isso funciona no Chrome, no Edge e no Safari). Aqui você grava e compara de ouvido com a
        pronúncia modelo. A gravação fica só no seu aparelho.
      </p>
      <div className="grid gap-3 rounded-2xl border-2 border-border p-5">
        <p lang={accent.slice(0, 2)} className="font-display text-2xl font-bold">
          {sentence.text}
        </p>
        {sentence.translation && <p className="text-muted">{sentence.translation}</p>}
        <AudioButton text={sentence.text} accent={accent} />
      </div>
      <Button size="lg" variant={rec ? "danger" : "primary"} onClick={rec ? () => rec.stop() : start}>
        {rec ? <Square className="size-5" /> : <Mic className="size-5" />}
        {rec ? "Parar" : "Gravar"}
      </Button>
      {url && (
        <label className="grid gap-1 text-sm font-semibold">
          Sua gravação
          <audio controls src={url} className="w-full" />
        </label>
      )}
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function SpeakPractice({ sentences, accent }: { sentences: Sentence[]; accent: string }) {
  const supported = useSyncExternalStore(
    noop,
    () => !!getCtor(),
    () => true,
  );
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
    r.onerror = (e) =>
      setError(e.error === "not-allowed" ? "Permita o uso do microfone para praticar." : "Não consegui ouvir. Tente de novo.");
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  const go = (n: number) => {
    setI(n);
    setResult(null);
  };
  const nav = (
    <div className="flex justify-between">
      <Button variant="outline" disabled={i === 0} onClick={() => go(i - 1)}>
        Anterior
      </Button>
      <span className="self-center text-sm text-muted tabular-nums">
        {i + 1}/{sentences.length}
      </span>
      <Button variant="outline" disabled={i >= sentences.length - 1} onClick={() => go(i + 1)}>
        Próxima
      </Button>
    </div>
  );

  if (!s) return <p className="text-muted">Complete uma lição para liberar frases de pronúncia.</p>;
  if (!supported)
    return (
      <div className="grid gap-5">
        <RecordCompare key={i} sentence={s} accent={accent} />
        {nav}
      </div>
    );

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-2xl border-2 border-border p-5">
        <p lang={accent.slice(0, 2)} className="font-display text-2xl font-bold">
          {result
            ? result.words.map((w, k) => (
                <span
                  key={k}
                  className={cn(
                    w.status === "ok" && "text-success",
                    w.status === "close" && "text-fire",
                    w.status === "miss" && "text-danger underline decoration-wavy",
                  )}
                >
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
            <strong className="font-display text-3xl">{Math.round(result.overall * 100)}%</strong> · entendi:{" "}
            <q lang={accent.slice(0, 2)}>{result.heard || "…"}</q>
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
      <p className="text-xs text-muted">
        <span className="text-success">verde</span> = certo · <span className="text-fire">laranja</span> = quase ·{" "}
        <span className="text-danger">vermelho</span> = não reconhecido. O reconhecimento é feito pelo navegador (no Chrome, o áudio passa
        pelos servidores do Google).
      </p>
      {nav}
    </div>
  );
}
