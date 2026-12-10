"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Snail, Volume2 } from "lucide-react";
import { Button } from "../ui/button";
import { speak as tts } from "@/lib/speak";

/** Plays generated audio (Piper) or falls back to the browser's speechSynthesis. */
/** slowOnReplay: dictation — first listen normal, every replay at 75%. */
export function AudioButton({ url, text, accent, autoPlay = false, big = false, slowOnReplay = false }: { url?: string; text?: string; accent: string; autoPlay?: boolean; big?: boolean; slowOnReplay?: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [rate, setRate] = useState(1);
  const plays = useRef(0);

  const play = useCallback(
    (r = rate) => {
      plays.current++;
      if (url) {
        audio.current ??= new Audio(url);
        audio.current.playbackRate = r;
        audio.current.currentTime = 0;
        audio.current.play().catch(() => speak(r));
      } else speak(r);
      function speak(sr: number) {
        if (text) tts(text, accent, sr * 0.9);
      }
    },
    [url, text, accent, rate],
  );

  useEffect(() => {
    if (autoPlay) play();
  }, [autoPlay, play]);

  return (
    <div className="flex items-center gap-2">
      <Button type="button" size={big ? "lg" : "icon"} className={big ? "size-20 rounded-2xl" : ""} onClick={() => play(slowOnReplay && plays.current > 0 ? Math.min(rate, 0.75) : rate)} aria-label="Ouvir">
        <Volume2 className={big ? "size-9" : "size-5"} />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Velocidade ${rate === 1 ? "normal" : "lenta"} — alternar`}
        aria-pressed={rate < 1}
        onClick={() => {
          const r = rate === 1 ? 0.6 : 1;
          setRate(r);
          play(r);
        }}
      >
        <Snail className="size-5" />
      </Button>
    </div>
  );
}
