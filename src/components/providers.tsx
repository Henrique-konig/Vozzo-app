"use client";
import { MotionConfig } from "motion/react";

/** Honors prefers-reduced-motion for every Motion animation. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
