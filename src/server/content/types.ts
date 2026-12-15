import type { CefrLevel, CommonError, ExerciseSource, Skill } from "./schema";

export type { CefrLevel, CommonError, Skill };

/** Compiled exercise (server only — contains the solution). */
export type Exercise = ExerciseSource & {
  id: string; // "pt-en.A1.u03.l02.e05"
  lessonId: string;
  level: CefrLevel;
  itemIds: string[];
  audio?: string; // hash of the text to be spoken (public/audio/<course>/<accent>/<hash>.mp3)
};

export type LearningItem = {
  id: string; // "pt-en.word.coffee"
  kind: "word" | "phrase" | "rule";
  term: string;
  translation: string;
  example?: string;
  level: CefrLevel;
  unitId: string;
  audio: string;
};

export type Lesson = { id: string; unitId: string; title: string; index: number; exerciseIds: string[] };

export type Unit = {
  id: string; // "pt-en.A1.u03"
  courseId: string;
  level: CefrLevel;
  number: number;
  title: string;
  goal: string;
  grammar: { key: string; note: string; contrast?: string }[];
  story?: { title: string; lines: { speaker: string; text: string; translation: string; audio: string }[] };
  lessonIds: string[];
  itemIds: string[];
  track?: string;
};

export type Course = {
  id: string; // "pt-en"
  from: string;
  to: string;
  unitIds: string[];
  /** Professional tracks: track → unit ids, in order. Not part of the CEFR path. */
  tracks: Record<string, string[]>;
};

export type CompiledContent = {
  version: string;
  courses: Record<string, Course>;
  units: Record<string, Unit>;
  lessons: Record<string, Lesson>;
  exercises: Record<string, Exercise>;
  items: Record<string, LearningItem>;
  commonErrors: Record<string, CommonError[]>; // by course
  /** Generated audio hashes per course and accent (from public/audio/<course>/<accent>/manifest.json). */
  audio: Record<string, Record<string, string[]>>;
  /** Tap-a-word dictionary per course: course language → pt (toPt) and pt → course language (fromPt), keys from glossKey. */
  glossary: Record<string, { toPt: Record<string, string>; fromPt: Record<string, string> }>;
};
