"use client";
import { useState, useTransition } from "react";
import { Pin, PinOff, EyeOff, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setCardFlagAction } from "@/server/actions/settings";

type Item = {
  itemId: string;
  term: string;
  translation: string;
  example?: string;
  strength: number;
  due: string;
  reps: number;
  lapses: number;
  wrongCount: number;
  mastered: boolean;
  pinned: boolean;
  suspended: boolean;
};

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function MemoryMap({ items, lang }: { items: Item[]; lang: string }) {
  const [open, setOpen] = useState<Item | null>(null);
  const [pending, start] = useTransition();
  if (!items.length) return <p className="text-muted">Faça sua primeira lição para ver sua memória aparecer aqui.</p>;

  const flag = (patch: { pinned?: boolean; suspended?: boolean }) =>
    start(async () => {
      if (!open) return;
      await setCardFlagAction({ itemId: open.itemId, ...patch });
      setOpen({ ...open, ...patch });
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2 rounded-2xl bg-[oklch(0.18_0.04_285)] p-4" aria-label="Palavras e força da memória">
        {items.map((i) => (
          <li key={i.itemId}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`${i.term}: ${i.strength}% de força`}
              className={cn("grid w-full place-items-center gap-1 rounded-xl p-2 text-center text-xs font-semibold text-white transition-transform hover:scale-105", open?.itemId === i.itemId && "ring-2 ring-white")}
            >
              <span
                className="size-4 rounded-full"
                style={{
                  background: i.suspended ? "oklch(0.6 0 0)" : `oklch(${0.45 + i.strength / 250} ${0.05 + i.strength / 600} ${50 + i.strength * 1.1})`,
                  boxShadow: i.suspended ? "none" : `0 0 ${4 + i.strength / 6}px oklch(0.8 0.15 ${50 + i.strength * 1.1} / ${0.3 + i.strength / 150})`,
                  opacity: 0.35 + i.strength / 155,
                }}
              />
              <span className="line-clamp-1" lang={lang}>{i.term}</span>
            </button>
          </li>
        ))}
      </ul>
      <aside className="h-fit rounded-2xl border border-border bg-surface p-5 shadow-card" aria-live="polite">
        {open ? (
          <div className="grid gap-2">
            <p className="font-display text-2xl font-bold" lang={lang}>{open.term}</p>
            <p className="text-muted">{open.translation}</p>
            {open.example && <p className="text-sm italic" lang={lang}>“{open.example}”</p>}
            <dl className="mt-2 grid grid-cols-2 gap-1 text-sm">
              <dt className="text-muted">Força</dt><dd className="font-semibold">{open.strength}%</dd>
              <dt className="text-muted">Revisões</dt><dd className="font-semibold">{open.reps}</dd>
              <dt className="text-muted">Esquecimentos</dt><dd className="font-semibold">{open.lapses}</dd>
              <dt className="text-muted">Próxima</dt><dd className="font-semibold">{fmt.format(new Date(open.due))}</dd>
            </dl>
            <div className="mt-3 grid gap-2">
              <Button variant="outline" size="sm" disabled={pending} onClick={() => flag({ pinned: !open.pinned })}>
                {open.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                {open.pinned ? "Desafixar" : "Quero aprender esta"}
              </Button>
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => flag({ suspended: !open.suspended })}>
                {open.suspended ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                {open.suspended ? "Voltar a revisar" : "Já sei — não revisar"}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-muted">Toque numa palavra para ver detalhes, fixar ou suspender.</p>
        )}
      </aside>
    </div>
  );
}
