"use client";
import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { ChevronsDown } from "lucide-react";
import { cn } from "@/lib/utils";

const PULL = 64;

/** "Não sei": drag the handle down (or tap it) to get an easier question in place of this one. */
export function PullEasier({ onPull, busy }: { onPull: () => void; busy: boolean }) {
  const y = useMotionValue(0);
  const progress = useTransform(y, [0, PULL], [0, 1]);
  const rotate = useTransform(y, [0, PULL], [0, 180]);
  const [armed, setArmed] = useState(false);
  // A drag also ends in a click on touch screens; only one of them may fire.
  const dragged = useRef(false);

  return (
    <motion.button
      type="button"
      drag={busy ? false : "y"}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.9 }}
      dragSnapToOrigin
      style={{ y }}
      onDragStart={() => (dragged.current = true)}
      onDrag={(_, i) => setArmed(i.offset.y >= PULL)}
      onDragEnd={(_, i) => {
        setArmed(false);
        if (i.offset.y >= PULL) onPull();
        setTimeout(() => (dragged.current = false), 0);
      }}
      onClick={() => {
        if (!dragged.current && !busy) onPull();
      }}
      disabled={busy}
      className={cn(
        "relative mb-5 inline-flex touch-none select-none items-center gap-2 overflow-hidden rounded-full border-2 border-dashed px-4 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60",
        armed ? "border-brand bg-brand-soft text-brand" : "border-border text-muted hover:border-brand hover:text-brand",
      )}
      aria-label="Não sei: trocar por uma pergunta mais fácil"
    >
      <motion.span aria-hidden className="absolute inset-0 origin-left bg-brand/10" style={{ scaleX: progress }} />
      <motion.span aria-hidden style={{ rotate }} className="relative">
        <ChevronsDown className="size-4" />
      </motion.span>
      <span className="relative">{busy ? "Trocando…" : armed ? "Solte para trocar" : "Não sei? Puxe para uma mais fácil"}</span>
    </motion.button>
  );
}
