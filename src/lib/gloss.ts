// Shared by the lesson player (which words can be tapped) and the server (which dictionary to try first).

export type GlossSide = "target" | "pt";
export type GlossSegment = { text: string; side: GlossSide };

const QUOTED = /('[^']+'|‘[^’]+’|"[^"]+"|“[^”]+”|\*[^*]+\*)/;

/**
 * Splits an exercise prompt into stretches in the course language ("target") and in Portuguese.
 * Translate/word bank prompts are Portuguese; fill-blank sentences are in the course language (a "(dica)" is Portuguese);
 * other prompts are Portuguese with the course language between quotes or asterisks.
 */
export function promptSegments(type: string, text: string): GlossSegment[] {
  if (type === "TRANSLATE_TYPE" || type === "WORD_BANK") return [{ text, side: "pt" }];
  if (type === "FILL_BLANK") return text.split(/(\([^)]*\))/).filter(Boolean).map((t) => ({ text: t, side: t.startsWith("(") ? "pt" : "target" }));
  return text
    .split(QUOTED)
    .filter(Boolean)
    .map((t) => ({ text: t, side: QUOTED.test(t) && new RegExp(`^${QUOTED.source}$`).test(t) ? "target" : "pt" }));
}

/** Words (letters, inner apostrophes and hyphens) and the text between them. */
export function splitWords(text: string): { text: string; word: boolean }[] {
  return text
    .split(/(\p{L}+(?:['’-]\p{L}+)*)/u)
    .filter(Boolean)
    .map((t) => ({ text: t, word: /^\p{L}/u.test(t) }));
}

/** Dictionary key: lower case, curly apostrophes straightened, no surrounding punctuation. */
export const glossKey = (w: string) =>
  w
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
