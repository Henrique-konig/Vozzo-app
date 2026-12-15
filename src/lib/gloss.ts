// Shared by the lesson player (which words can be tapped) and the server (which dictionary to try first).

export type GlossSide = "target" | "pt";
/** side null: instructions around the content ("Qual está certa?"), shown as plain text and never looked up. */
export type GlossSegment = { text: string; side: GlossSide | null };

const QUOTED = /('[^']+'|‘[^’]+’|"[^"]+"|“[^”]+”|\*[^*]+\*)/;

/**
 * Splits an exercise prompt into the content to study and the instructions around it.
 * Translate/word bank prompts are all content, in Portuguese. Fill-blank sentences are content in the course language;
 * their "(dica)" is already a hint. Other prompts are instructions with the content between quotes or asterisks.
 */
export function promptSegments(type: string, text: string): GlossSegment[] {
  if (type === "TRANSLATE_TYPE" || type === "WORD_BANK") return [{ text, side: "pt" }];
  if (type === "FILL_BLANK") return text.split(/(\([^)]*\))/).filter(Boolean).map((t) => ({ text: t, side: t.startsWith("(") ? null : "target" }));
  const whole = new RegExp(`^${QUOTED.source}$`);
  return text
    .split(QUOTED)
    .filter(Boolean)
    .map((t) => ({ text: t, side: whole.test(t) ? "target" : null }));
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

/** Words of a prompt that can be tapped, with the dictionary to try first. */
export const tappableWords = (type: string, text: string) =>
  promptSegments(type, text).flatMap((seg) => (seg.side ? splitWords(seg.text).filter((p) => p.word).map((p) => ({ word: p.text, side: seg.side as GlossSide })) : []));
