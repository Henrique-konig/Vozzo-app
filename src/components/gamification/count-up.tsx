"use client";
import { useEffect, useRef } from "react";

/** Number that counts up from 0 when it appears; shows the final value without JS or with reduced motion. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      el.textContent = Math.round(value * (1 - (1 - t) ** 3)).toLocaleString("pt-BR");
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span ref={ref} className={className}>{value.toLocaleString("pt-BR")}</span>;
}
