import { createHash } from "node:crypto";
import { normalize } from "../src/server/domain/answer-check";
import type { ExerciseSource } from "../src/server/content/schema";

/** Stable audio file name for a spoken text (public/audio/<course>/<accent>/<hash>.mp3). */
export const audioHash = (text: string) => createHash("sha1").update(text.trim()).digest("hex").slice(0, 12);

export const slug = (s: string, lang = "en") =>
  normalize(s, lang)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Every target-language string in an exercise (used for item detection and audio). */
export function targetTexts(ex: ExerciseSource): string[] {
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
      return ex.options;
    case "LISTEN_SELECT":
      return [ex.prompt.audioText];
    case "LISTEN_TYPE":
      return [ex.prompt.audioText, ...ex.solution.accepted];
    case "MATCH_PAIRS":
      return ex.pairs.map((p) => p[0]);
    case "FILL_BLANK":
      return [ex.prompt.text.replace("___", ex.solution.accepted[0])];
    default:
      return ex.solution.accepted;
  }
}

/** Item ids whose term appears as whole words in the exercise's target texts. */
export function detectItems(ex: ExerciseSource, items: { id: string; term: string }[], lang = "en"): string[] {
  const hay = ` ${targetTexts(ex).map((t) => normalize(t, lang)).join(" | ")} `;
  const explicit = new Set((ex.items ?? []).map((t) => normalize(t, lang)));
  return items
    .filter((it) => {
      const term = normalize(it.term.replace(/\.\.\.|…/g, ""), lang).trim();
      return explicit.has(normalize(it.term, lang)) || (term.length > 0 && hay.includes(` ${term} `));
    })
    .map((it) => it.id);
}
