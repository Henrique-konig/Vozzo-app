"use client";
import { useState } from "react";
import { Check, Flame, RotateCcw, X } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { cn } from "@/lib/utils";
import { fx } from "@/lib/sound";

// A real exercise from the course (same audio files), playable on the landing page with no account.
const DEMOS = [
  {
    flag: "🇬🇧",
    name: "Inglês",
    accent: "en-US",
    audio: "/audio/pt-en/en-US/a7499d28ea5e.mp3",
    prompt: "Eu tenho 30 anos.",
    options: ["I have 30 years.", "I'm 30 years old.", "I have 30 years old."],
    right: 1,
    why: (
      <>
        Idade usa <em>be</em>, não <em>have</em>: erro clássico de brasileiro.
      </>
    ),
  },
  {
    flag: "🇩🇪",
    name: "Alemão",
    accent: "de-DE",
    audio: "/audio/pt-de/de-DE/64121bed1205.mp3",
    prompt: "Eu tenho 25 anos.",
    options: ["Ich bin 25 Jahre alt.", "Ich habe 25 Jahre.", "Ich habe 25 Jahre alt."],
    right: 0,
    why: (
      <>
        Idade usa <em>sein</em>, não <em>haben</em>: o mesmo erro do português.
      </>
    ),
  },
  {
    flag: "🇪🇸",
    name: "Espanhol",
    accent: "es-ES",
    audio: "/audio/pt-es/es-ES/63e8bc39cc3d.mp3",
    prompt: "Eu tenho 30 anos.",
    options: ["Soy 30 años.", "Tengo 30 años.", "Estoy con 30 años."],
    right: 1,
    why: (
      <>
        Aqui é igual ao português: idade usa <em>tener</em>. A pegadinha é achar que é <em>ser</em>, como no inglês.
      </>
    ),
  },
];

export function TryIt() {
  const [lang, setLang] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const d = DEMOS[lang];
  const ok = picked === d.right;

  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/30 to-fire/30 blur-2xl" />
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex gap-1 rounded-full bg-surface-2 p-1" role="group" aria-label="Idioma do exemplo">
            {DEMOS.map((x, i) => (
              <button
                key={x.flag}
                type="button"
                aria-pressed={lang === i}
                onClick={() => {
                  fx("tap");
                  setLang(i);
                  setPicked(null);
                }}
                className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold transition-colors sm:px-3", lang === i ? "bg-surface shadow-card" : "text-muted hover:text-fg")}
              >
                <span aria-hidden className="max-[359px]:hidden">{x.flag} </span>{x.name}
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 font-bold text-fire" aria-label="Sequência de 12 dias">
            <Flame className="size-5 fill-fire" aria-hidden /> 12
          </span>
        </div>
        <p className="text-sm text-muted">Experimente: traduza</p>
        <p className="mb-4 text-2xl font-bold">{d.prompt}</p>
        <div className="grid gap-2">
          {d.options.map((o, i) => {
            const state = picked === null ? "idle" : i === d.right ? "right" : i === picked ? "wrong" : "off";
            return (
              <button
                key={o}
                type="button"
                disabled={picked !== null}
                onClick={() => {
                  setPicked(i);
                  fx(i === d.right ? "correct" : "wrong");
                }}
                className={cn(
                  "flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-semibold transition-all duration-200",
                  state === "idle" && "border-border hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft active:translate-y-0",
                  state === "right" && "animate-pop border-success bg-success-soft",
                  state === "wrong" && "animate-shake border-danger bg-danger-soft text-danger line-through",
                  state === "off" && "border-border opacity-50",
                )}
              >
                {o}
                {state === "right" && <Check className="size-5 text-success" aria-label="Certa" />}
                {state === "wrong" && <X className="size-5" aria-label="Errada" />}
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          {picked !== null && (
            <div key={`${lang}-${picked}`} className={cn("mt-4 animate-rise rounded-xl p-3 text-sm", ok ? "bg-success-soft" : "bg-danger-soft")}>
              <p className="font-bold">{ok ? "Isso! Ouça como se fala:" : "Quase todo brasileiro erra essa."}</p>
              <p className="mt-1 text-muted">{d.why}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <AudioButton key={d.audio} url={d.audio} text={d.options[d.right]} accent={d.accent} autoPlay={ok} />
                <button type="button" onClick={() => setPicked(null)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  <RotateCcw className="size-4" aria-hidden /> De novo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
