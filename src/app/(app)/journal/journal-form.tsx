"use client";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { CheckCircle2, Lightbulb, RefreshCw, Sparkles } from "lucide-react";
import { FixList, InlineDiff } from "@/components/journal/inline-diff";
import { Button } from "@/components/ui/button";
import { Md } from "@/lib/md";
import { writeJournalAction } from "@/server/actions/practice";

type Result = Extract<Awaited<ReturnType<typeof writeJournalAction>>, { ok: true }>["data"];

/** Browser-side check: each learner uses their own LanguageTool quota (the API allows CORS). */
async function checkInBrowser(url: string, text: string, language: string): Promise<unknown> {
  try {
    const res = await fetch(url, {
      method: "POST",
      body: new URLSearchParams({ text, language, motherTongue: "pt-BR" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { matches?: unknown }).matches ?? null;
  } catch {
    return null; // offline, blocked or slow: the server tries instead
  }
}

const IDEAS = [
  "O que você comeu hoje e onde?",
  "Como foi o seu trabalho ou estudo hoje?",
  "Descreva alguém que você viu hoje.",
  "O que você vai fazer amanhã?",
  "Qual foi a melhor parte do seu dia?",
  "Conte algo que deu errado hoje.",
  "Como está o tempo aí? O que você vestiu?",
  "O que você comprou recentemente?",
  "Descreva o lugar onde você está agora.",
  "O que você fez no último fim de semana?",
  "Que música, série ou filme você curtiu esta semana?",
  "Um plano para as próximas férias.",
];

type CommonError = { key: string; title: string; explanation: string };

export function JournalForm({ checkerUrl, language, lang, placeholder, writtenToday, seed, errors }: { checkerUrl: string; language: string; lang: string; placeholder: string; writtenToday: boolean; seed: number; errors: CommonError[] }) {
  const [text, setText] = useState("");
  const [idea, setIdea] = useState(seed % IDEAS.length);
  const [res, setRes] = useState<(Result & { original: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const words = text.match(/\p{L}+/gu)?.length ?? 0;
  const byKey = new Map(errors.map((e) => [e.key, e]));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const t = text.trim();
      const r = await writeJournalAction(t, await checkInBrowser(checkerUrl, t, language));
      setError(r.ok ? null : r.error);
      if (r.ok) setRes({ ...r.data, original: t });
    });
  }

  return (
    <div className="grid gap-4">
      <form onSubmit={submit} className="grid gap-4 rounded-3xl border border-border bg-surface p-5 shadow-card md:p-7">
        <div className="flex items-start gap-3 rounded-2xl bg-brand-soft p-4 text-brand">
          <Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p className="flex-1 text-sm font-semibold">
            Ideia: {IDEAS[idea]}
          </p>
          <button type="button" onClick={() => setIdea((idea + 1) % IDEAS.length)} className="inline-flex shrink-0 items-center gap-1 text-xs font-bold hover:underline">
            <RefreshCw className="size-3.5" aria-hidden /> outra
          </button>
        </div>
        <label htmlFor="journal" className="sr-only">Hoje eu…</label>
        <textarea
          id="journal"
          rows={6}
          maxLength={1500}
          lang={lang}
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-y rounded-2xl border-0 bg-surface-2 p-4 text-lg leading-relaxed outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-semibold tabular-nums text-fg">{words}</span> {words === 1 ? "palavra" : "palavras"} · {text.length}/1500
            {writtenToday || res ? " · já escreveu hoje: reescrever é prática, sem XP" : " · a primeira do dia vale +10 XP"}
          </p>
          <Button type="submit" disabled={pending || text.trim().length < 10}>
            <Sparkles className="size-4" /> {pending ? "Corrigindo…" : "Corrigir"}
          </Button>
        </div>
        <p className="text-xs text-muted">O texto é enviado ao LanguageTool (serviço gratuito) só para a correção.</p>
        <p role="status" aria-live="polite" className="sr-only">{res ? `${res.fixes.length} correções` : ""}</p>
        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      </form>

      {res && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 rounded-3xl border-2 border-brand/30 bg-surface p-5 shadow-card md:p-7" aria-label="Correção">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Correção</h2>
            {res.xp > 0 && <span className="rounded-full bg-brand px-3 py-1 text-sm font-bold text-brand-fg">+{res.xp} XP</span>}
          </div>
          {!res.grammarChecked && <p className="rounded-2xl bg-warn/15 p-3 text-sm">O corretor de gramática está fora do ar. Salvamos seu texto e checamos só os erros típicos de brasileiro. Envie de novo mais tarde para a correção completa.</p>}
          {res.grammarChecked && !res.fixes.length && !res.brErrors.length ? (
            <p className="flex items-center gap-2 text-lg font-semibold text-success"><CheckCircle2 className="size-6" /> Nenhum erro encontrado. Muito bem!</p>
          ) : (
            <>
              {res.fixes.length > 0 && <InlineDiff text={res.original} fixes={res.fixes} lang={lang} />}
              {res.fixes.length > 0 && <FixList fixes={res.fixes} />}
              {res.brErrors.map((k) => {
                const ce = byKey.get(k);
                return ce ? (
                  <p key={k} className="rounded-2xl bg-fire/10 p-3 text-sm">🇧🇷 <strong>{ce.title}:</strong> <Md text={ce.explanation} /></p>
                ) : null;
              })}
              <div className="rounded-2xl bg-surface-2 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Versão corrigida</p>
                <p className="mt-1 text-lg" lang={lang}>{res.corrected}</p>
              </div>
            </>
          )}
        </motion.section>
      )}
    </div>
  );
}
