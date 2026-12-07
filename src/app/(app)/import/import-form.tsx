"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { importTextAction } from "@/server/actions/practice";

export function ImportForm({ langName, lang }: { langName: string; lang: string }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await importTextAction({ title, text });
          if (r && !r.ok) setError(r.error);
        });
      }}
    >
      <label className="grid gap-1 font-semibold">
        Título
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required placeholder="Ex.: Letra de Yesterday" />
      </label>
      <label className="grid gap-1 font-semibold">
        Texto em {langName}
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={10000} required lang={lang} />
      </label>
      <p className="text-xs text-muted">Use só textos para estudo pessoal. Eles ficam privados na sua conta.</p>
      <Button type="submit" disabled={pending || !title.trim() || text.trim().length < 20}>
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
