"use client";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { speak } from "@/lib/speak";

/** Speaks one word or phrase: the course's generated audio when there is one, else the browser voice. */
export function SayWord({ word, url, accent, className, children, label }: { word: string; url?: string; accent: string; className?: string; children: React.ReactNode; label?: string }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  return (
    <button
      type="button"
      className={cn("transition-transform hover:scale-105 active:scale-95", className)}
      onClick={() => {
        if (!url) return speak(word, accent, 0.8);
        audio.current ??= new Audio(url);
        audio.current.currentTime = 0;
        audio.current.play().catch(() => speak(word, accent, 0.8));
      }}
      aria-label={`Ouvir “${label ?? word}”`}
    >
      {children}
    </button>
  );
}
