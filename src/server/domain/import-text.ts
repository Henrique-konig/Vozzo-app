import { normalize } from "./answer-check";

/** D7 — splits imported text and classifies words against what the learner studied. Pure. */
export type WordClass = "known" | "course" | "new";
export type ImportAnalysis = { sentences: { text: string; unknown: string[] }[]; knownRatio: number; topNew: { word: string; count: number }[] };

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[\p{Lu}0-9"“„'])/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

export function analyzeImport(text: string, known: Set<string>, course: Set<string>, maxSentences = 200, lang = "en"): ImportAnalysis {
  const sentences = splitSentences(text).slice(0, maxSentences);
  const counts = new Map<string, number>();
  let total = 0;
  let knownCount = 0;
  const out = sentences.map((s) => {
    const words = normalize(s, lang).split(" ").filter((w) => /\p{L}/u.test(w));
    const unknown: string[] = [];
    for (const w of words) {
      total++;
      if (known.has(w)) knownCount++;
      else {
        unknown.push(w);
        if (!course.has(w)) counts.set(w, (counts.get(w) ?? 0) + 1);
      }
    }
    return { text: s, unknown: [...new Set(unknown)] };
  });
  const topNew = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([word, count]) => ({ word, count }));
  return { sentences: out, knownRatio: total ? knownCount / total : 0, topNew };
}
