"use client";
import { MotionConfig } from "motion/react";
import { Pwa } from "./pwa";

/** Honors prefers-reduced-motion for every Motion animation. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Pwa>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </Pwa>
  );
}
