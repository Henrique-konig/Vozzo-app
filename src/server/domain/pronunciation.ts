import { levenshtein, normalize } from "./answer-check";

/** D6 — scores a speech-recognition transcript against the target sentence. Pure. */
export type WordScore = { word: string; status: "ok" | "close" | "miss" };

export function scorePronunciation(target: string, heard: string, lang = "en"): { overall: number; words: WordScore[] } {
  const want = normalize(target, lang).split(" ").filter(Boolean);
  const got = normalize(heard, lang).split(" ").filter(Boolean);
  let j = 0;
  const words = want.map((word): WordScore => {
    // Look a few words ahead so one inserted/dropped word does not cascade into misses.
    for (let k = j; k < Math.min(got.length, j + 3); k++) {
      const d = levenshtein(word, got[k]);
      if (d === 0 || d <= Math.max(1, Math.floor(word.length / 3))) {
        j = k + 1;
        return { word, status: d === 0 ? "ok" : "close" };
      }
    }
    return { word, status: "miss" };
  });
  const pts = words.reduce((s, w) => s + (w.status === "ok" ? 1 : w.status === "close" ? 0.5 : 0), 0);
  return { overall: words.length ? pts / words.length : 0, words };
}

/** The recognizer returns several guesses; score each and keep the one closest to the target. */
export function scoreBest(target: string, heard: string[], lang = "en") {
  const tries = (heard.length ? heard : [""]).map((h) => ({ heard: h, ...scorePronunciation(target, h, lang) }));
  return tries.reduce((best, t) => (t.overall > best.overall ? t : best));
}
