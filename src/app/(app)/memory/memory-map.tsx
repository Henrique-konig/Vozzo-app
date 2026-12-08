"use client";
import { useRef, useState, useTransition } from "react";
import { motion } from "motion/react";
import { Eye, EyeOff, Pin, PinOff, Search, X } from "lucide-react";
import { AudioButton } from "@/components/lesson/audio-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setCardFlagAction } from "@/server/actions/settings";

type Item = {
  itemId: string;
  term: string;
  translation: string;
  example?: string;
  level: string;
  strength: number;
  due: string;
  reps: number;
  lapses: number;
  wrongCount: number;
  mastered: boolean;
  pinned: boolean;
  suspended: boolean;
  audioUrl?: string;
};

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

/** Strength bands shared by the dots, the legend and the filter. */
const BANDS = [
  { key: "weak", label: "Esquecendo", test: (i: Item) => !i.suspended && i.strength < 50, color: "oklch(0.68 0.2 30)" },
  { key: "fading", label: "Enfraquecendo", test: (i: Item) => !i.suspended && i.strength >= 50 && i.strength < 80, color: "oklch(0.8 0.16 75)" },
  { key: "strong", label: "Firme", test: (i: Item) => !i.suspended && i.strength >= 80, color: "oklch(0.78 0.17 150)" },
  { key: "off", label: "Já sei", test: (i: Item) => i.suspended, color: "oklch(0.6 0 0)" },
] as const;
type BandKey = (typeof BANDS)[number]["key"];
const bandOf = (i: Item) => BANDS.find((b) => b.test(i)) ?? BANDS[2];

function Detail({ item, lang, accent, pending, onFlag, onClose }: { item: Item; lang: string; accent: string; pending: boolean; onFlag: (p: { pinned?: boolean; suspended?: boolean }) => void; onClose?: () => void }) {
  const band = bandOf(item);
  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-3xl font-extrabold leading-tight" lang={lang}>{item.term}</p>
          <p className="text-muted">{item.translation}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-full p-2 text-muted hover:bg-surface-2"><X className="size-5" /></button>
        )}
      </div>
      <AudioButton url={item.audioUrl} text={item.term} accent={accent} />
      {item.example && <p className="rounded-2xl bg-surface-2 p-3 text-sm italic" lang={lang}>“{item.example}”</p>}
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold" style={{ color: band.color }}>{band.label}</span>
          <span className="font-display text-xl font-extrabold tabular-nums">{item.strength}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
          <motion.div key={item.itemId} className="h-full rounded-full" style={{ background: band.color }} initial={{ width: 0 }} animate={{ width: `${item.strength}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center text-sm">
        {[["Revisões", item.reps], ["Esqueceu", item.lapses], ["Nível", item.level]].map(([k, val]) => (
          <div key={k} className="rounded-2xl bg-surface-2 p-2">
            <dd className="font-display text-lg font-extrabold">{val}</dd>
            <dt className="text-xs text-muted">{k}</dt>
          </div>
        ))}
      </dl>
      {!item.suspended && <p className="text-sm text-muted">Próxima revisão: <b className="text-fg">{fmt.format(new Date(item.due))}</b></p>}
      <div className="grid gap-2">
        <Button variant="outline" size="sm" disabled={pending} onClick={() => onFlag({ pinned: !item.pinned })}>
          {item.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
          {item.pinned ? "Desafixar" : "Quero aprender esta"}
        </Button>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => onFlag({ suspended: !item.suspended })}>
          {item.suspended ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
          {item.suspended ? "Voltar a revisar" : "Já sei, não revisar"}
        </Button>
      </div>
    </div>
  );
}

export function MemoryMap({ items: initial, lang, accent }: { items: Item[]; lang: string; accent: string }) {
  const [items, setItems] = useState(initial);
  const [openId, setOpenId] = useState<string | null>(null);
  const [band, setBand] = useState<BandKey | "all" | "pinned">("all");
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const sheet = useRef<HTMLDialogElement>(null);
  if (!items.length) return <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted">Faça sua primeira lição para ver sua memória aparecer aqui.</p>;

  const open = items.find((i) => i.itemId === openId) ?? null;
  const term = q.trim().toLowerCase();
  const shown = items.filter(
    (i) =>
      (band === "all" || (band === "pinned" ? i.pinned : bandOf(i).key === band)) &&
      (!term || i.term.toLowerCase().includes(term) || i.translation.toLowerCase().includes(term)),
  );

  const select = (id: string) => {
    setOpenId(id);
    if (!matchMedia("(min-width: 1024px)").matches) sheet.current?.showModal();
  };
  const flag = (patch: { pinned?: boolean; suspended?: boolean }) =>
    start(async () => {
      if (!open) return;
      await setCardFlagAction({ itemId: open.itemId, ...patch });
      setItems((all) => all.map((i) => (i.itemId === open.itemId ? { ...i, ...patch } : i)));
    });
  const chips: { key: typeof band; label: string; count: number; color?: string }[] = [
    { key: "all", label: "Todas", count: items.length },
    ...BANDS.map((b) => ({ key: b.key, label: b.label, count: items.filter(b.test).length, color: b.color })),
    { key: "pinned", label: "Fixadas", count: items.filter((i) => i.pinned).length },
  ];

  return (
    <section className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h2 className="text-xl font-bold">Suas palavras</h2>
        <label className="relative md:w-72">
          <span className="sr-only">Buscar palavra</span>
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar palavra ou tradução" className="h-11 w-full rounded-2xl border border-border bg-surface pr-3 pl-9 text-sm outline-none focus:border-brand" />
        </label>
      </div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {chips.filter((c) => c.count > 0 || c.key === "all").map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={band === c.key}
            onClick={() => setBand(c.key)}
            className={cn("inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors", band === c.key ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:text-fg")}
          >
            {c.color && <span className="size-2.5 rounded-full" style={{ background: c.color }} />}
            {c.label} <span className="tabular-nums opacity-70">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <ul className="grid min-h-40 grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] content-start gap-1 rounded-3xl md:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] md:gap-2 bg-[oklch(0.18_0.04_285)] p-4 md:p-5" aria-label="Palavras e força da memória">
          {shown.map((i) => {
            const b = bandOf(i);
            return (
              <li key={i.itemId}>
                <button
                  type="button"
                  onClick={() => select(i.itemId)}
                  aria-label={`${i.term}: ${i.strength}% de força`}
                  className={cn("grid w-full place-items-center gap-1.5 rounded-2xl p-2.5 text-center text-sm font-semibold text-white transition hover:scale-105 hover:bg-white/5", openId === i.itemId && "bg-white/10 ring-2 ring-white/80")}
                >
                  <span className="relative size-4 rounded-full" style={{ background: b.color, boxShadow: i.suspended ? "none" : `0 0 ${6 + i.strength / 5}px ${b.color}`, opacity: i.suspended ? 0.5 : 0.45 + i.strength / 180 }}>
                    {i.pinned && <Pin className="absolute -top-2 -right-3 size-3 text-white" aria-hidden />}
                  </span>
                  <span className="line-clamp-1 w-full" lang={lang}>{i.term}</span>
                </button>
              </li>
            );
          })}
          {!shown.length && <li className="col-span-full py-8 text-center text-sm text-white/60">Nenhuma palavra aqui.</li>}
        </ul>
        <aside className="hidden rounded-3xl border border-border bg-surface p-6 shadow-card lg:sticky lg:top-28 lg:block" aria-live="polite">
          {open ? <Detail item={open} lang={lang} accent={accent} pending={pending} onFlag={flag} /> : <p className="text-muted">Toque numa palavra para ouvir, ver o exemplo e decidir se ela continua na revisão.</p>}
        </aside>
      </div>

      <dialog ref={sheet} onClick={(e) => e.target === sheet.current && sheet.current.close()} aria-label="Detalhes da palavra" className="more-sheet mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/50 lg:hidden">
        <div className="px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {open && <Detail item={open} lang={lang} accent={accent} pending={pending} onFlag={flag} onClose={() => sheet.current?.close()} />}
        </div>
      </dialog>
    </section>
  );
}
