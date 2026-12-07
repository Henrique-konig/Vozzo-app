"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type FlameStatus = "lit" | "at-risk" | "out";

const LABEL: Record<FlameStatus, string> = { lit: "acesa hoje", "at-risk": "em risco — estude hoje", out: "apagada" };

/** Streak flame: lit (done today), at-risk (pulsing, weaker), out (grey). */
export function StreakFlame({ status, count, size = 28, ignite = false, className }: { status: FlameStatus; count: number; size?: number; ignite?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const colors =
    status === "out"
      ? ["var(--border)", "var(--muted)"]
      : ["var(--fire)", "var(--fire-2)"];
  return (
    <span className={cn("inline-flex items-center gap-1 font-display font-extrabold tabular-nums", status === "out" ? "text-muted" : "text-fire", className)} title={`Sequência ${LABEL[status]}`}>
      <motion.svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden
        initial={ignite && !reduce ? { scale: 0.2, opacity: 0 } : false}
        animate={
          reduce
            ? undefined
            : status === "at-risk"
              ? { scale: [1, 0.9, 1], opacity: [1, 0.55, 1] }
              : ignite
                ? { scale: [0.2, 1.35, 1], opacity: 1, rotate: [0, -8, 6, 0] }
                : undefined
        }
        transition={status === "at-risk" ? { duration: 1.6, repeat: Infinity } : { duration: 0.8, ease: "easeOut" }}
      >
        <defs>
          <linearGradient id={`fl-${status}`} x1="0" x2="0" y1="1" y2="0">
            <stop offset="0" stopColor={colors[1]} />
            <stop offset="1" stopColor={colors[0]} />
          </linearGradient>
        </defs>
        <path
          d="M12 2c.6 3.2 2.6 4.9 4.3 6.6C18 10.3 19 12.2 19 14.5A7 7 0 0 1 5 14.5c0-2 .8-3.6 2-4.9.3 1.6 1.2 2.6 2.4 3.1C9.1 9 10.4 5.2 12 2Z"
          fill={`url(#fl-${status})`}
        />
        {status !== "out" && <path d="M12 21a3.2 3.2 0 0 1-3.2-3.2c0-1.6 1.4-2.6 2.3-4 .3 1 .9 1.6 1.6 1.9.4-.9.8-1.8.9-2.9 1.2 1.3 1.6 2.8 1.6 4A3.2 3.2 0 0 1 12 21Z" fill="oklch(0.95 0.12 90)" />}
      </motion.svg>
      <span className="sr-only">Sequência de </span>
      {count}
      <span className="sr-only"> dias, {LABEL[status]}</span>
    </span>
  );
}
