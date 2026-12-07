import { z } from "zod";

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const SKILLS = ["VOCABULARY", "GRAMMAR", "READING", "LISTENING", "WRITING", "SPEAKING"] as const;
export const TRACKS = ["travel", "job-interview", "tech", "exchange", "customer-service", "college", "shows"] as const;

export const cefrSchema = z.enum(CEFR);
export const skillSchema = z.enum(SKILLS);
export type CefrLevel = z.infer<typeof cefrSchema>;
export type Skill = z.infer<typeof skillSchema>;

const nonEmpty = z.string().trim().min(1);
const accepted = z.array(nonEmpty).min(1);
const common = {
  skill: skillSchema,
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(nonEmpty).min(1, "every exercise needs at least one tag"),
  items: z.array(nonEmpty).optional(), // item terms practiced; auto-detected when absent
  commonErrorKeys: z.array(nonEmpty).default([]),
  tracks: z.array(z.enum(TRACKS)).default([]),
  explanation: z.string().optional(), // shown after answering
};

export const exerciseSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("MULTIPLE_CHOICE"),
    prompt: z.object({ text: nonEmpty }),
    options: z.array(nonEmpty).min(2).max(4),
    solution: z.object({ index: z.number().int().min(0) }),
    ...common,
  }),
  z.object({
    type: z.literal("TRANSLATE_TYPE"),
    prompt: z.object({ text: nonEmpty }),
    solution: z.object({ accepted }),
    ...common,
  }),
  z.object({
    type: z.literal("WORD_BANK"),
    prompt: z.object({ text: nonEmpty }),
    distractors: z.array(nonEmpty).default([]),
    solution: z.object({ accepted }),
    ...common,
  }),
  z.object({
    type: z.literal("MATCH_PAIRS"),
    prompt: z.object({ text: nonEmpty }).default({ text: "Ligue os pares" }),
    pairs: z.array(z.tuple([nonEmpty, nonEmpty])).min(3).max(6),
    ...common,
  }),
  z.object({
    type: z.literal("FILL_BLANK"),
    prompt: z.object({ text: nonEmpty.refine((t) => t.includes("___"), "FILL_BLANK prompt needs ___"), hint: z.string().optional() }),
    options: z.array(nonEmpty).optional(),
    solution: z.object({ accepted }),
    ...common,
  }),
  z.object({
    type: z.literal("LISTEN_TYPE"),
    prompt: z.object({ audioText: nonEmpty }),
    solution: z.object({ accepted }),
    ...common,
  }),
  z.object({
    type: z.literal("LISTEN_SELECT"),
    prompt: z.object({ audioText: nonEmpty }),
    options: z.array(nonEmpty).min(2).max(4),
    solution: z.object({ index: z.number().int().min(0) }),
    ...common,
  }),
]);

export const itemSchema = z.object({
  kind: z.enum(["word", "phrase", "rule"]),
  term: nonEmpty,
  translation: nonEmpty,
  example: z.string().optional(),
});

export const unitFileSchema = z.object({
  course: nonEmpty,
  level: cefrSchema,
  unit: z.number().int().min(1),
  /** Professional track (e.g. "electrical"): its own path, outside the CEFR path and the exams. */
  track: z.string().regex(/^[a-z-]+$/).optional(),
  status: z.enum(["draft", "reviewed"]),
  title: nonEmpty,
  goal: nonEmpty,
  grammar: z
    .array(z.object({ key: nonEmpty, note: nonEmpty, contrast: z.string().optional() })) // contrast = D2 "como difere do português"
    .default([]),
  items: z.array(itemSchema).min(1),
  story: z
    .object({ title: nonEmpty, lines: z.array(z.object({ speaker: nonEmpty, text: nonEmpty, translation: nonEmpty })).min(2) })
    .optional(),
  lessons: z.array(z.object({ title: nonEmpty, exercises: z.array(exerciseSchema).min(3) })).min(1),
});

export const commonErrorSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(["false-friend", "literal-translation", "preposition", "grammar", "pronunciation", "spelling"]),
  title: nonEmpty,
  explanation: nonEmpty,
  wrong: z.array(nonEmpty).min(1),
  right: z.array(nonEmpty).min(1),
  /** Regexes (case-insensitive) matched against a normalized wrong answer. */
  patterns: z.array(nonEmpty).default([]),
});
export const commonErrorFileSchema = z.object({ course: nonEmpty, errors: z.array(commonErrorSchema).min(1) });

export type ExerciseSource = z.infer<typeof exerciseSchema>;
export type UnitFile = z.infer<typeof unitFileSchema>;
export type CommonError = z.infer<typeof commonErrorSchema>;
