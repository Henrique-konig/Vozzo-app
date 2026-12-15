"use client";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { promptSegments, splitWords, type GlossSide } from "@/lib/gloss";

export type GlossResult = { gloss: string | null; hinted?: boolean } | { error: string };
type Lookup = (word: string, side: GlossSide) => Promise<GlossResult>;

/** Set by the lesson player; without it (exams, landing) prompts stay plain text. */
export const GlossContext = createContext<Lookup | null>(null);

/** An exercise prompt whose words can be tapped for their translation. */
export function TapText({ text, type }: { text: string; type: string }) {
  const lookup = useContext(GlossContext);
  const [open, setOpen] = useState<{ i: number; text: string; right?: boolean } | null>(null);
  const cache = useRef(new Map<string, GlossResult>());
  const root = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  if (!lookup) return <>{text}</>;

  const tap = async (i: number, word: string, side: GlossSide, el: HTMLElement) => {
    if (open?.i === i) return setOpen(null);
    const key = `${side}:${word.toLowerCase()}`;
    const right = el.getBoundingClientRect().left > window.innerWidth / 2; // keep the bubble on screen
    setOpen({ i, text: "…", right });
    const r = cache.current.get(key) ?? (await lookup(word, side));
    if (!("error" in r)) cache.current.set(key, { gloss: r.gloss }); // the hint note shows only on the first tap
    const msg = "error" in r ? r.error : r.gloss ? `${word}: ${r.gloss}` : `${word}: sem tradução no dicionário`;
    setOpen((o) => (o?.i === i ? { ...o, text: "hinted" in r && r.hinted ? `${msg} · conta como dica` : msg } : o));
  };

  let n = 0;
  return (
    <span ref={root}>
      {promptSegments(type, text).map((seg) => {
        const side = seg.side;
        if (!side) return <span key={n++}>{seg.text}</span>;
        return splitWords(seg.text).map((p) => {
          if (!p.word) return <span key={n++}>{p.text}</span>;
          const i = n++;
          return (
            <span key={i} className="relative inline-block">
              <button
                type="button"
                data-gloss
                aria-expanded={open?.i === i}
                aria-describedby={open?.i === i ? tipId : undefined}
                onClick={(e) => tap(i, p.text, side, e.currentTarget)}
                className="cursor-help rounded underline decoration-border decoration-dotted decoration-2 underline-offset-4 hover:decoration-brand focus-visible:outline-2 focus-visible:outline-brand"
              >
                {p.text}
              </button>
              {open?.i === i && (
                <span
                  id={tipId}
                  role="tooltip"
                  className={cn(
                    "absolute top-full z-20 mt-1 w-max max-w-[min(16rem,80vw)] rounded-xl bg-fg px-3 py-1.5 text-sm font-semibold text-bg shadow-lg",
                    open.right ? "right-0" : "left-0",
                  )}
                >
                  {open.text}
                </span>
              )}
            </span>
          );
        });
      })}
    </span>
  );
}
