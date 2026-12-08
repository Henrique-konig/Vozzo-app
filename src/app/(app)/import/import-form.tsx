"use client";
import { useState, useTransition } from "react";
import { ClipboardPaste, Music, Newspaper, Mail, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { importTextAction } from "@/server/actions/practice";

const KINDS = [
  { icon: Music, label: "Música", title: "Letra de " },
  { icon: Tv, label: "Série", title: "Cena de " },
  { icon: Newspaper, label: "Notícia", title: "Notícia: " },
  { icon: Mail, label: "E-mail", title: "E-mail de " },
] as const;

const MIN = 20;
const MAX = 10000;

export function ImportForm({ langName, lang }: { langName: string; lang: string }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const words = text.split(/\s+/).filter(Boolean).length;
  const short = text.trim().length < MIN;

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await importTextAction({ title, text });
          if (r && !r.ok) setError(r.error);
        });
      }}
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de texto">
        {KINDS.map(({ icon: Icon, label, title: t }) => (
          <button
            key={label}
            type="button"
            onClick={() => setTitle((cur) => (cur.trim() ? cur : t))}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3.5 py-2 text-sm font-semibold text-muted transition-colors hover:text-fg"
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      <label className="grid gap-1 font-semibold">
        Título
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required placeholder="Ex.: Letra de Yesterday" />
      </label>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="import-text" className="font-semibold">
            Texto em {langName}
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-surface-2"
            onClick={async () => {
              try {
                const clip = await navigator.clipboard.readText();
                if (clip) setText(clip.slice(0, MAX));
              } catch {
                setError("Não deu para ler a área de transferência. Cole com o teclado.");
              }
            }}
          >
            <ClipboardPaste className="size-4" aria-hidden /> Colar
          </button>
        </div>
        <Textarea id="import-text" value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={MAX} required lang={lang} />
        <p className={cn("text-xs tabular-nums", short && text ? "text-danger" : "text-muted")} aria-live="polite">
          {short ? `Mínimo de ${MIN} caracteres` : `${words} palavras`} · {text.length}/{MAX}
        </p>
      </div>
      <p className="text-xs text-muted">Use só textos para estudo pessoal. Eles ficam privados na sua conta.</p>
      <Button type="submit" size="lg" disabled={pending || !title.trim() || short}>
        {pending ? "Analisando…" : "Analisar"}
      </Button>
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
