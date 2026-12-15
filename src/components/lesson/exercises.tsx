"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { AudioButton } from "./audio-button";
import type { ExerciseProps } from "./types";
import { TapText } from "./tap-text";
import { langName } from "@/lib/courses";

const optionClass = (selected: boolean, locked: boolean) =>
  cn(
    "flex w-full items-center gap-3 rounded-xl border-2 border-b-4 p-4 text-left text-lg font-semibold transition-colors",
    selected ? "border-brand bg-brand-soft text-brand" : "border-border bg-surface hover:bg-surface-2",
    locked && "pointer-events-none",
  );

export function ChoiceExercise({ exercise, value, onChange, locked, accent }: ExerciseProps) {
  const options = exercise.options ?? [];
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) onChange({ index: n - 1 });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, options.length, onChange]);

  return (
    <div className="grid gap-6">
      {exercise.type === "LISTEN_SELECT" ? (
        <div className="flex justify-center">
          <AudioButton url={exercise.audioUrl} text={exercise.ttsText} accent={accent} autoPlay big slowOnReplay />
        </div>
      ) : (
        <p className="text-2xl font-bold">
          <TapText text={exercise.prompt ?? ""} type={exercise.type} />
        </p>
      )}
      <div role="radiogroup" className="grid gap-3">
        {options.map((o, i) => (
          <motion.button
            key={i}
            type="button"
            role="radio"
            aria-checked={value?.index === i}
            className={optionClass(value?.index === i, locked)}
            onClick={() => onChange({ index: i })}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0, scale: value?.index === i ? [1, 1.03, 1] : 1 }}
            transition={{ delay: i * 0.05, type: "spring", stiffness: 400, damping: 28 }}
            whileTap={{ scale: 0.97 }}
          >
            <kbd className="grid size-7 shrink-0 place-items-center rounded-md border border-border text-sm text-muted">{i + 1}</kbd>
            {o}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function TypeExercise({ exercise, value, onChange, locked, accent }: ExerciseProps) {
  const listen = exercise.type === "LISTEN_TYPE";
  const [before, after] = (exercise.prompt ?? "").split("___");
  return (
    <div className="grid gap-6">
      {listen ? (
        <div className="flex justify-center">
          <AudioButton url={exercise.audioUrl} text={exercise.ttsText} accent={accent} autoPlay big slowOnReplay />
        </div>
      ) : exercise.type === "FILL_BLANK" ? (
        <p className="text-2xl font-bold">
          {before}
          <span className="mx-1 inline-block min-w-16 border-b-4 border-brand text-brand">{value?.text || " "}</span>
          {after}
        </p>
      ) : (
        <p className="text-2xl font-bold">
          <TapText text={exercise.prompt ?? ""} type={exercise.type} />
        </p>
      )}
      {exercise.hint && <p className="text-sm text-muted">Dica: {exercise.hint}</p>}
      {exercise.type === "FILL_BLANK" && exercise.options ? (
        <div className="flex flex-wrap gap-3">
          {exercise.options.map((o, i) => (
            <motion.button
              key={o}
              type="button"
              aria-pressed={value?.text === o}
              className={cn(optionClass(value?.text === o, locked), "w-auto")}
              onClick={() => onChange({ text: o })}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {o}
            </motion.button>
          ))}
        </div>
      ) : (
        <textarea
          autoFocus
          disabled={locked}
          rows={3}
          lang={accent.slice(0, 2)}
          autoCapitalize="sentences"
          autoCorrect="off"
          spellCheck={false}
          aria-label={listen ? "Escreva o que ouviu" : `Sua resposta em ${langName(accent)}`}
          placeholder={`${listen ? "Escreva" : "Digite"} em ${langName(accent)}…`}
          value={value?.text ?? ""}
          onChange={(e) => onChange(e.target.value.trim() ? { text: e.target.value } : null)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) e.preventDefault(); // Enter = check (handled by player)
          }}
          className="w-full resize-none rounded-xl border-2 border-border bg-surface-2 p-4 text-lg outline-none focus:border-brand"
        />
      )}
    </div>
  );
}

export function WordBankExercise({ exercise, onChange, locked }: ExerciseProps) {
  const tokens = useMemo(() => (exercise.tokens ?? []).map((t, i) => ({ t, i })), [exercise.tokens]);
  const [picked, setPicked] = useState<number[]>([]); // component is remounted per exercise
  const update = (next: number[]) => {
    setPicked(next);
    onChange(next.length ? { tokens: next.map((i) => tokens[i].t) } : null);
  };
  return (
    <div className="grid gap-6">
      <p className="text-2xl font-bold">
          <TapText text={exercise.prompt ?? ""} type={exercise.type} />
        </p>
      <div className="flex min-h-28 flex-wrap content-start gap-2 border-y-2 border-border py-3" aria-label="Sua frase">
        {picked.map((i) => (
          <motion.button layoutId={`tok-${i}`} key={i} type="button" disabled={locked} className="rounded-xl border-2 border-b-4 border-border bg-surface px-3 py-2 font-semibold" onClick={() => update(picked.filter((p) => p !== i))}>
            {tokens[i].t}
          </motion.button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2" aria-label="Palavras disponíveis">
        {tokens.map(({ t, i }) =>
          picked.includes(i) ? (
            <span key={i} className="rounded-xl bg-surface-2 px-3 py-2 font-semibold text-transparent">
              {t}
            </span>
          ) : (
            <motion.button layoutId={`tok-${i}`} key={i} type="button" disabled={locked} className="rounded-xl border-2 border-b-4 border-border bg-surface px-3 py-2 font-semibold hover:bg-surface-2" onClick={() => update([...picked, i])}>
              {t}
            </motion.button>
          ),
        )}
      </div>
    </div>
  );
}

export function MatchPairsExercise({ exercise, onChange, locked, accent }: ExerciseProps) {
  const left = exercise.left ?? [];
  const right = exercise.right ?? [];
  const [sel, setSel] = useState<{ side: "l" | "r"; v: string } | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const pairedL = new Set(pairs.map((p) => p[0]));
  const pairedR = new Set(pairs.map((p) => p[1]));

  const pick = (side: "l" | "r", v: string) => {
    if (locked) return;
    // tap a paired item to undo it
    const existing = pairs.find((p) => (side === "l" ? p[0] : p[1]) === v);
    if (existing) {
      const next = pairs.filter((p) => p !== existing);
      setPairs(next);
      onChange(null);
      return;
    }
    if (!sel || sel.side === side) return setSel({ side, v });
    const pair: [string, string] = side === "l" ? [v, sel.v] : [sel.v, v];
    const next = [...pairs, pair];
    setPairs(next);
    setSel(null);
    onChange(next.length === left.length ? { pairs: next } : null);
  };

  const cls = (paired: boolean, selected: boolean) =>
    cn(
      "rounded-xl border-2 border-b-4 p-3 text-center font-semibold transition-colors",
      paired ? "border-brand/40 bg-brand-soft text-brand" : selected ? "border-brand bg-brand-soft" : "border-border bg-surface hover:bg-surface-2",
    );

  return (
    <div className="grid gap-4">
      <p className="text-muted">Toque em uma palavra e depois no par dela. Toque num par feito para desfazer.</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-3">
          {left.map((v, i) => (
            <motion.button
              key={v}
              type="button" lang={accent.slice(0, 2)}
              className={cls(pairedL.has(v), sel?.side === "l" && sel.v === v)}
              onClick={() => pick("l", v)}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0, scale: pairedL.has(v) ? [1, 1.08, 1] : 1 }}
              transition={{ delay: i * 0.04 }}
              whileTap={{ scale: 0.95 }}
            >
              {v}
            </motion.button>
          ))}
        </div>
        <div className="grid gap-3">
          {right.map((v, i) => (
            <motion.button
              key={v}
              type="button"
              className={cls(pairedR.has(v), sel?.side === "r" && sel.v === v)}
              onClick={() => pick("r", v)}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0, scale: pairedR.has(v) ? [1, 1.08, 1] : 1 }}
              transition={{ delay: i * 0.04 }}
              whileTap={{ scale: 0.95 }}
            >
              {v}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExerciseView(props: ExerciseProps) {
  switch (props.exercise.type) {
    case "MULTIPLE_CHOICE":
    case "LISTEN_SELECT":
      return <ChoiceExercise {...props} />;
    case "WORD_BANK":
      return <WordBankExercise {...props} />;
    case "MATCH_PAIRS":
      return <MatchPairsExercise {...props} />;
    default:
      return <TypeExercise {...props} />;
  }
}
