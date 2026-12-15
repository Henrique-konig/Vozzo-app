import { glossKey, type GlossSide } from "@/lib/gloss";

export type Glossary = { toPt: Record<string, string>; fromPt: Record<string, string> };
export type GlossHit = { word: string; gloss: string; side: GlossSide };

/** Forms to try for a tapped word, most specific first ("teacher's" → "teacher"). */
function candidates(word: string): string[] {
  const k = glossKey(word);
  const out = [k];
  if (k.endsWith("'s")) out.push(k.slice(0, -2));
  return out;
}

/**
 * Looks a word up in the preferred side's dictionary, then in the other one
 * (a quoted Portuguese phrase in a prompt is still Portuguese). Undefined when unknown.
 */
export function lookupGloss(g: Glossary | undefined, word: string, side: GlossSide): GlossHit | undefined {
  if (!g) return undefined;
  const order: GlossSide[] = side === "target" ? ["target", "pt"] : ["pt", "target"];
  for (const s of order) {
    const dict = s === "target" ? g.toPt : g.fromPt;
    for (const k of candidates(word)) if (Object.hasOwn(dict, k)) return { word: k, gloss: dict[k], side: s };
  }
  return undefined;
}
