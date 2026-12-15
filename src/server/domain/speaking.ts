import { CEFR, type CefrLevel } from "../content/schema";

export type SpeakCandidate = { key: string; words: string[]; level: CefrLevel; studied: boolean };

function shuffle<T>(a: T[], random: () => number): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/**
 * Next sentences to practice, never ending: first ones with words the learner keeps missing, then examples of
 * words they studied, then the rest from the easiest level up (shuffled inside each group). Sentences already
 * seen in this session come last, so when the pool runs out it starts over instead of stopping.
 */
export function nextSentences<T extends SpeakCandidate>(pool: T[], opts: { seen: Set<string>; hardWords: Set<string>; limit: number; random?: () => number }): T[] {
  const random = opts.random ?? Math.random;
  const group = (c: T) => (c.words.some((w) => opts.hardWords.has(w)) ? 0 : c.studied ? 1 : 2 + CEFR.indexOf(c.level));
  const ordered = shuffle(pool, random).sort((a, b) => group(a) - group(b));
  const fresh = ordered.filter((c) => !opts.seen.has(c.key));
  return [...fresh, ...ordered.filter((c) => opts.seen.has(c.key))].slice(0, opts.limit);
}
