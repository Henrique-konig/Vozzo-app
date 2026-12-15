import type { Metadata } from "next";
import { Ear, Target, Trophy } from "lucide-react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { pronunciationStats, speakingSentences } from "@/server/services/practice";
import { getViewer } from "@/server/services/user";
import { wordAudio } from "@/server/content/public";
import { SayWord } from "@/components/say-word";
import { SpeakPractice } from "./speak-practice";

export const metadata: Metadata = { title: "Pronúncia" };

/** Sounds Brazilians usually trip on, per target language. */
const TIPS: Record<string, { sound: string; tip: string }[]> = {
  en: [
    { sound: "th", tip: "Ponta da língua entre os dentes: think, this. Não vira “f”, “t” nem “d”." },
    { sound: "h", tip: "No começo da palavra é só um sopro: house, hello. Nunca mudo, nunca “r”." },
    { sound: "-ed", tip: "Quase sempre sem vogal extra: worked = “workt”, played = “playd”." },
    { sound: "i / ee", tip: "ship é curto, sheep é longo. A diferença muda a palavra." },
    { sound: "fim em consoante", tip: "Não acrescente “i” no fim: big, not, good. Termine seco." },
  ],
  de: [
    { sound: "ch", tip: "Depois de e/i é um chiado suave (ich). Depois de a/o/u vem do fundo da garganta (Bach)." },
    { sound: "ü / ö", tip: "ü: faça bico de “u” e diga “i”. ö: bico de “o” e diga “ê”." },
    { sound: "r", tip: "No fim da sílaba quase vira “a”: besser = “béssa”." },
    { sound: "fim surdo", tip: "b, d, g no fim soam p, t, k: Hund = “hunt”." },
    { sound: "z / s", tip: "z = “ts” (Zeit); s antes de vogal é zumbido (Sonne)." },
  ],
  es: [
    { sound: "d / t + i", tip: "Não vira “dji” nem “tchi”: día = “dí-a”, tiempo = “tiêmpo”." },
    { sound: "-o / -e no fim", tip: "O final é “o” e “e” de verdade: como ≠ “comu”, grande ≠ “grandi”." },
    { sound: "j / g + e, i", tip: "Som forte da garganta, como o “rr” carioca: jamón, gente." },
    { sound: "v = b", tip: "Não existe “v” com os dentes: vaca soa “baca”." },
    { sound: "ll / y", tip: "Quase um “i” forte ou o “j” de “já”: calle, yo (na Argentina, “ch”)." },
  ],
};

const tone = (s: number) => (s >= 0.85 ? "text-success" : s >= 0.6 ? "text-fire" : "text-danger");

export default async function SpeakPage({ searchParams }: { searchParams: Promise<{ text?: string }> }) {
  const v = await getViewer();
  const custom = z.string().trim().min(1).max(300).safeParse((await searchParams).text);
  const stats = await pronunciationStats(v.user.id, v.course.lang);
  const sentences = await speakingSentences(v.user.id, v.courseId, v.accent, { hardWords: stats.hardWords.map((w) => w.word) });
  const list = custom.success ? [{ key: "custom", itemId: undefined, text: custom.data, translation: "" }, ...sentences] : sentences;
  const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 md:gap-10">
      <header className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Pronúncia</h1>
          <p className="max-w-prose text-muted">Ouça a frase, fale e veja palavra por palavra o que foi entendido. Toque numa palavra para ouvir só ela.</p>
        </div>
        <div className="flex gap-3">
          {[
            { icon: Target, value: pct(stats.average), label: "média recente", cls: "text-brand" },
            { icon: Trophy, value: pct(stats.best), label: "melhor nota", cls: "text-warn" },
            { icon: Ear, value: String(stats.total), label: "tentativas", cls: "text-success" },
          ].map((s) => (
            <div key={s.label} className="min-w-24 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card">
              <p className="flex items-center gap-1.5 font-display text-2xl font-extrabold tabular-nums"><s.icon className={cn("size-5", s.cls)} />{s.value}</p>
              <p className="text-xs text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
        <SpeakPractice sentences={list} accent={v.accent} />

        <aside className="grid gap-4 lg:sticky lg:top-28">
          {stats.hardWords.length > 0 && (
            <Card className="grid gap-3 p-5">
              <h2 className="font-bold">Palavras que mais travam</h2>
              <ul className="flex flex-wrap gap-2">
                {stats.hardWords.map((w) => (
                  <li key={w.word}>
                    <SayWord word={w.word} url={wordAudio(v.courseId, v.accent, w.word)} accent={v.accent} className="rounded-full bg-danger-soft px-3 py-1.5 text-sm font-semibold text-danger">
                      {w.word} <span className="text-xs opacity-70">×{w.n}</span>
                    </SayWord>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted">Toque para ouvir.</p>
            </Card>
          )}
          <Card className="grid gap-3 p-5">
            <h2 className="font-bold">Sons difíceis para brasileiros</h2>
            <ul className="grid gap-3">
              {(TIPS[v.course.lang] ?? []).map((t) => (
                <li key={t.sound} className="grid grid-cols-[auto_1fr] items-start gap-3 text-sm">
                  <span className="min-w-12 rounded-lg bg-brand-soft px-2 py-1 text-center font-display font-extrabold text-brand">{t.sound}</span>
                  <span className="text-muted">{t.tip}</span>
                </li>
              ))}
            </ul>
          </Card>
          {stats.recent.length > 0 && (
            <Card className="grid gap-3 p-5">
              <h2 className="font-bold">Últimas tentativas</h2>
              <ul className="grid gap-2">
                {stats.recent.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 text-sm">
                    <span className={cn("w-11 shrink-0 font-display font-extrabold tabular-nums", tone(a.overall))}>{Math.round(a.overall * 100)}%</span>
                    <span className="truncate text-muted" lang={v.course.lang}>{a.text}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
