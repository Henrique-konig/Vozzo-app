"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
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

export function JournalForm({ checkerUrl, language, lang, placeholder }: { checkerUrl: string; language: string; lang: string; placeholder: string }) {
  const [text, setText] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const t = text.trim();
      const r = await writeJournalAction(t, await checkInBrowser(checkerUrl, t, language));
      setError(r.ok ? null : r.error);
      if (r.ok) setRes(r.data);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor="journal" className="font-semibold">
        Hoje eu…
      </label>
      <Textarea id="journal" rows={5} maxLength={1500} lang={lang} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} />
      <p className="text-xs text-muted">O texto é enviado ao LanguageTool (serviço gratuito) só para correção.</p>
      <Button type="submit" disabled={pending || text.trim().length < 10}>
        {pending ? "Corrigindo…" : "Corrigir"}
      </Button>
      <p role="status" aria-live="polite" className="sr-only">
        {res ? `${res.fixes.length} correções` : ""}
      </p>
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
      {res && (
        <div className="grid gap-3 rounded-2xl border-2 border-border p-4">
          {res.xp > 0 && <p className="font-bold text-brand">+{res.xp} XP</p>}
          {!res.grammarChecked && <p className="text-sm text-muted">O corretor de gramática está fora do ar. Salvamos seu texto e checamos só os erros de brasileiro. Envie de novo mais tarde para a correção completa.</p>}
          {res.grammarChecked && !res.fixes.length && !res.brErrors.length ? (
            <p className="font-semibold text-success">Nenhum erro encontrado. Muito bem!</p>
          ) : (
            <>
              <p>
                <span className="text-sm font-semibold text-muted">Versão corrigida: </span>
                {res.corrected}
              </p>
              <ul className="grid gap-2">
                {res.fixes.map((f) => (
                  <li key={f.offset} className="text-sm">
                    <del className="text-danger">{f.from}</del> → <ins className="font-semibold text-success no-underline">{f.to}</ins>
                    <span className="block text-muted">{f.explanation}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </form>
  );
}
