"use client";
import { useLayoutEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";

/** A number that counts up from 0 the first time it is on screen. The final value is in the HTML,
 *  so screen readers, tests and no-JS all see the real number. */
export function CountUp({ value, suffix = "", duration = 1.1, className }: { value: number; suffix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce || value === 0) return;
    const show = (n: number) => (el.textContent = `${Math.round(n).toLocaleString("pt-BR")}${suffix}`);
    let stop = () => {};
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      stop = animate(0, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: show }).stop;
    });
    show(0);
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
      show(value);
    };
  }, [value, suffix, duration, reduce]);
  return (
    <span ref={ref} className={className}>
      {value.toLocaleString("pt-BR")}
      {suffix}
    </span>
  );
}
