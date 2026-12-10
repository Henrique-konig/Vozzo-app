import "server-only";
import type { Exercise } from "./types";
import { optionOrder } from "../domain/answer-check";
import { hasAudio } from "./index";
import { audioHash } from "./audio-hash";

/** What the client may see BEFORE answering. Never includes the solution. */
export type PublicExercise = {
  id: string;
  type: Exercise["type"];
  skill: Exercise["skill"];
  prompt?: string;
  hint?: string;
  options?: string[];
  tokens?: string[];
  left?: string[];
  right?: string[];
  audioUrl?: string;
  /** Only when no generated audio exists: text for the browser's speechSynthesis fallback. */
  ttsText?: string;
  /** An easier exercise can take this one's place ("Não sei"). Set by the lesson service. */
  canSwap?: boolean;
};

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function audioUrl(courseId: string, accent: string, hash: string) {
  return `/audio/${courseId}/${accent}/${hash}.mp3`;
}

/** Audio for a single word as the scorer or the importer writes it (lowercase): tries "Kaffee" for "kaffee" too. */
export function wordAudio(courseId: string, accent: string, word: string): string | undefined {
  return audioFor(courseId, accent, word) ?? audioFor(courseId, accent, word.charAt(0).toUpperCase() + word.slice(1));
}

/** URL of the generated audio for a text, when it exists. */
export function audioFor(courseId: string, accent: string, text: string): string | undefined {
  const h = audioHash(text);
  return hasAudio(courseId, accent, h) ? audioUrl(courseId, accent, h) : undefined;
}

const shown = (ex: Exercise & { options: string[] }) => optionOrder(ex.id, ex.options.length).map((i) => ex.options[i]);

export function toPublic(ex: Exercise, courseId: string, accent: string): PublicExercise {
  const base = { id: ex.id, type: ex.type, skill: ex.skill };
  const audio = () =>
    ex.audio && hasAudio(courseId, accent, ex.audio)
      ? { audioUrl: audioUrl(courseId, accent, ex.audio) }
      : { ttsText: ex.type === "LISTEN_TYPE" || ex.type === "LISTEN_SELECT" ? ex.prompt.audioText : undefined };
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
      return { ...base, prompt: ex.prompt.text, options: shown(ex) };
    case "TRANSLATE_TYPE":
      return { ...base, prompt: ex.prompt.text };
    case "WORD_BANK":
      return { ...base, prompt: ex.prompt.text, tokens: shuffle([...ex.solution.accepted[0].split(" ").filter(Boolean), ...ex.distractors]) };
    case "MATCH_PAIRS":
      return { ...base, prompt: ex.prompt.text, left: shuffle(ex.pairs.map((p) => p[0])), right: shuffle(ex.pairs.map((p) => p[1])) };
    case "FILL_BLANK":
      return { ...base, prompt: ex.prompt.text, hint: ex.prompt.hint, options: ex.options && shuffle(ex.options) };
    case "LISTEN_TYPE":
      return { ...base, ...audio() };
    case "LISTEN_SELECT":
      return { ...base, options: shown(ex), ...audio() };
  }
}
