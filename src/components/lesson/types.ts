import { langName } from "@/lib/courses";
export type PublicExercise = {
  id: string;
  type: "MULTIPLE_CHOICE" | "TRANSLATE_TYPE" | "WORD_BANK" | "MATCH_PAIRS" | "FILL_BLANK" | "LISTEN_TYPE" | "LISTEN_SELECT";
  skill: string;
  prompt?: string;
  hint?: string;
  options?: string[];
  tokens?: string[];
  left?: string[];
  right?: string[];
  audioUrl?: string;
  ttsText?: string;
  /** An easier exercise can take this one's place ("Não sei"). */
  canSwap?: boolean;
};

export type Answer = { text?: string; tokens?: string[]; index?: number; pairs?: [string, string][] };

export type ExerciseProps = {
  exercise: PublicExercise;
  value: Answer | null;
  onChange: (a: Answer | null) => void;
  locked: boolean;
  accent: string;
};

const TITLES: Record<PublicExercise["type"], string> = {
  MULTIPLE_CHOICE: "Escolha a resposta certa",
  TRANSLATE_TYPE: "Traduza para o {lang}",
  WORD_BANK: "Monte a frase em {lang}",
  MATCH_PAIRS: "Ligue os pares",
  FILL_BLANK: "Complete a frase",
  LISTEN_TYPE: "Escreva o que você ouvir",
  LISTEN_SELECT: "O que você ouviu?",
};

/** Instruction shown above an exercise, in the course's language name. */
export const titleFor = (type: PublicExercise["type"], accent: string) => TITLES[type].replace("{lang}", langName(accent));
