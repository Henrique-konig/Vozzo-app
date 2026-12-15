"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Mic, Square } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { moreSentencesAction, pronunciationAction } from "@/server/actions/practice";
import { SayWord } from "@/components/say-word";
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

type Sentence = { key: string; itemId?: string; text: string; translation: string; audioUrl?: string };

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
        <AudioButton url={sentence.audioUrl} text={sentence.text} accent={accent} />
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

const shownWords = (text: string, n: number) => {
  const w = text.split(/\s+/).filter(Boolean);
  return w.length === n ? w : undefined;
};

const verdict = (s: number) =>
  s >= 0.95 ? { text: "Perfeito!", cls: "text-success", ring: "var(--success)" }
  : s >= 0.8 ? { text: "Muito bem!", cls: "text-success", ring: "var(--success)" }
  : s >= 0.6 ? { text: "Quase lá", cls: "text-fire", ring: "var(--fire)" }
  : { text: "Tente de novo", cls: "text-danger", ring: "var(--danger)" };

function ScoreRing({ value }: { value: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const v = verdict(value);
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-20 shrink-0">
        <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
          <motion.circle cx="40" cy="40" r={r} fill="none" stroke={v.ring} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value) }} transition={{ duration: 0.8, ease: "easeOut" }} />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-xl font-extrabold tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <p className={cn("font-display text-2xl font-extrabold", v.cls)}>{v.text}</p>
    </div>
  );
}

export function SpeakPractice({ sentences: first, accent }: { sentences: Sentence[]; accent: string }) {
  const [sentences, setSentences] = useState(first);
  const [round, setRound] = useState(1);
  const [loading, setLoading] = useState(false);
  const seen = useRef<string[]>([]);
  const supported = useSyncExternalStore(
    noop,
    () => !!getCtor(),
    () => true,
  );
  const [i, setI] = useState(0);
  const [listening, setListening] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ heard: string; overall: number; words: (WordScore & { url?: string })[] } | null>(null);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const s = sentences[i];
  const lang = accent.slice(0, 2);

  function listen() {
    const Ctor = getCtor();
    if (!Ctor) return;
    setError(null);
    setResult(null);
    const r = new Ctor();
    r.lang = accent;
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.onresult = async (e) => {
      const first = e.results[0];
      const heard = first ? Array.from({ length: first.length }, (_, k) => first[k].transcript) : [];
      setChecking(true);
      const res = await pronunciationAction({ text: s.text, heard, accent, itemId: s.itemId });
      setChecking(false);
      if (res.ok) {
        setResult(res.data);
        setScores((all) => ({ ...all, [i]: Math.max(all[i] ?? 0, res.data.overall) }));
      } else setError(res.error);
    };
    r.onerror = (e) =>
      setError(e.error === "not-allowed" ? "Permita o uso do microfone para praticar." : e.error === "no-speech" ? "Não ouvi nada. Fale mais perto do microfone." : "Não consegui ouvir. Tente de novo.");
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  const go = (n: number) => {
    setI(n);
    setResult(null);
    setError(null);
  };

  /** Endless practice: the next batch skips what this session already showed (and repeats only when all were seen). */
  async function more() {
    setLoading(true);
    seen.current = [...seen.current, ...sentences.map((x) => x.key)].slice(-2000);
    const res = await moreSentencesAction(seen.current);
    setLoading(false);
    if (!res.ok) return setError(res.error);
    setSentences(res.data);
    setScores({});
    setRound((r) => r + 1);
    go(0);
  }

  if (!s) return <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted">Complete uma lição para liberar frases de pronúncia.</p>;

  const dots = (
    <ol className="flex flex-wrap justify-center gap-1.5" aria-label="Frases">
      {sentences.map((_, k) => {
        const sc = scores[k];
        return (
          <li key={k}>
            <button
              type="button"
              onClick={() => go(k)}
              aria-label={`Frase ${k + 1}${sc !== undefined ? `: ${Math.round(sc * 100)}%` : ""}`}
              aria-current={k === i ? "step" : undefined}
              className={cn(
                "block h-2.5 rounded-full transition-all",
                k === i ? "w-7" : "w-2.5",
                sc === undefined ? (k === i ? "bg-brand" : "bg-border") : sc >= 0.8 ? "bg-success" : sc >= 0.6 ? "bg-fire" : "bg-danger",
              )}
            />
          </li>
        );
      })}
    </ol>
  );
  const nav = (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <Button variant="outline" disabled={i === 0} onClick={() => go(i - 1)} className="justify-self-start">
        <ChevronLeft className="size-4" /> Anterior
      </Button>
      <span className="text-center text-sm tabular-nums text-muted">
        {i + 1}/{sentences.length}
        {round > 1 && <span className="block text-xs">rodada {round}</span>}
      </span>
      {i < sentences.length - 1 ? (
        <Button variant={result && result.overall >= 0.8 ? "primary" : "outline"} onClick={() => go(i + 1)} className="justify-self-end">
          Próxima <ChevronRight className="size-4" />
        </Button>
      ) : (
        <Button variant="primary" disabled={loading} onClick={more} className="justify-self-end">
          {loading ? "Carregando…" : "Mais frases"} <ChevronRight className="size-4" />
        </Button>
      )}
    </div>
  );

  if (!supported)
    return (
      <div className="grid gap-5">
        {dots}
        <RecordCompare key={i} sentence={s} accent={accent} />
        {nav}
      </div>
    );

  return (
    <div className="grid gap-6">
      {dots}
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="grid gap-5 rounded-3xl border border-border bg-surface p-6 shadow-card md:p-8">
          <p lang={lang} className="flex flex-wrap gap-x-2 gap-y-1 font-display text-3xl font-bold leading-snug md:text-4xl">
            {result
              ? result.words.map((w, k, all) => (
                  <SayWord
                    key={k}
                    word={w.word}
                    url={w.url}
                    // The scorer works on normalized words; show the sentence as written when the words line up one to one.
                    label={shownWords(s.text, all.length)?.[k]}
                    accent={accent}
                    className={cn("rounded-lg px-1", w.status === "ok" && "text-success", w.status === "close" && "bg-fire/10 text-fire", w.status === "miss" && "bg-danger-soft text-danger underline decoration-wavy decoration-2 underline-offset-8")}
                  >
                    {shownWords(s.text, all.length)?.[k] ?? w.word}
                  </SayWord>
                ))
              : s.text}
          </p>
          {s.translation && <p className="text-lg text-muted">{s.translation}</p>}
          <AudioButton key={i} url={s.audioUrl} text={s.text} accent={accent} />
        </motion.div>
      </AnimatePresence>

      <div className="grid justify-items-center gap-3">
        <div className="relative grid place-items-center">
          {listening && (
            <>
              <motion.span aria-hidden className="absolute size-24 rounded-full bg-danger/25" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />
              <motion.span aria-hidden className="absolute size-24 rounded-full bg-danger/25" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: 0.6 }} />
            </>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={listening ? () => rec.current?.stop() : listen}
            disabled={checking}
            aria-label={listening ? "Parar" : "Falar"}
            className={cn("relative grid size-24 place-items-center rounded-full text-white shadow-lg transition-colors disabled:opacity-60", listening ? "bg-danger" : "bg-gradient-to-br from-brand to-fire-2")}
          >
            {listening ? <Square className="size-9 fill-white" /> : <Mic className="size-10" />}
          </motion.button>
        </div>
        <p className="text-sm font-semibold text-muted" aria-live="polite">{checking ? "Conferindo…" : listening ? "Ouvindo… fale a frase" : result ? "Toque para tentar de novo" : "Toque e fale"}</p>
      </div>

      <div role="status" aria-live="polite">
        {result && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-3 rounded-3xl bg-surface-2 p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6">
            <ScoreRing value={result.overall} />
            <p className="text-sm text-muted">
              Entendi: <q className="font-semibold text-fg" lang={lang}>{result.heard || "…"}</q>
            </p>
          </motion.div>
        )}
      </div>
      {error && <p role="alert" className="text-center font-semibold text-danger">{error}</p>}
      {nav}
      <p className="text-center text-xs text-muted">
        <span className="font-semibold text-success">verde</span> = certo · <span className="font-semibold text-fire">laranja</span> = quase · <span className="font-semibold text-danger">vermelho</span> = não reconhecido. O reconhecimento é feito pelo navegador (no Chrome, o áudio passa pelos servidores do Google).
      </p>
    </div>
  );
}
