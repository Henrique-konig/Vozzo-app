"use client";
import { cn } from "@/lib/utils";

/** Speaks one word (or phrase) with the browser voice. */
export function SayWord({ word, accent, className, children, label }: { word: string; accent: string; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      className={cn("transition-transform hover:scale-105 active:scale-95", className)}
      onClick={() => {
        if (!("speechSynthesis" in window)) return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(word);
        u.lang = accent;
        u.rate = 0.8;
        speechSynthesis.speak(u);
      }}
      aria-label={`Ouvir “${label ?? word}”`}
    >
      {children}
    </button>
  );
}

