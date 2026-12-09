"use client";
import { cn } from "@/lib/utils";
import { speak } from "@/lib/speak";

/** Speaks one word (or phrase) with the browser voice. */
export function SayWord({ word, accent, className, children, label }: { word: string; accent: string; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      className={cn("transition-transform hover:scale-105 active:scale-95", className)}
      onClick={() => speak(word, accent, 0.8)}
      aria-label={`Ouvir “${label ?? word}”`}
    >
      {children}
    </button>
  );
}

