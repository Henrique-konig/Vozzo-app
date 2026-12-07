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
};

export type Answer = { text?: string; tokens?: string[]; index?: number; pairs?: [string, string][] };

export type ExerciseProps = {
  exercise: PublicExercise;
  value: Answer | null;
  onChange: (a: Answer | null) => void;
  locked: boolean;
  accent: string;
};

export const TITLES: Record<PublicExercise["type"], string> = {
  MULTIPLE_CHOICE: "Escolha a resposta certa",
  TRANSLATE_TYPE: "Traduza para o inglês",
  WORD_BANK: "Monte a frase em inglês",
  MATCH_PAIRS: "Ligue os pares",
  FILL_BLANK: "Complete a frase",
  LISTEN_TYPE: "Escreva o que você ouvir",
  LISTEN_SELECT: "O que você ouviu?",
};
