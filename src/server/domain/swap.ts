import type { Exercise } from "../content/types";

/** How hard an exercise type is to answer: recognizing beats producing, typing is hardest. */
const TYPE_EFFORT: Record<Exercise["type"], number> = {
  MULTIPLE_CHOICE: 0,
  MATCH_PAIRS: 0,
  LISTEN_SELECT: 1,
  FILL_BLANK: 1,
  WORD_BANK: 2,
  LISTEN_TYPE: 3,
  TRANSLATE_TYPE: 3,
};

export const effort = (ex: Pick<Exercise, "type" | "difficulty">) => ex.difficulty * 2 + TYPE_EFFORT[ex.type];

/**
 * "Não sei": an easier exercise to put in place of `ex`. Pure.
 * Prefers one that practices the same words, then the easiest; never one already in the session.
 */
export function easierExercise(ex: Exercise, pool: Exercise[], inSession: Set<string>): Exercise | undefined {
  const items = new Set(ex.itemIds);
  const overlap = (e: Exercise) => e.itemIds.filter((i) => items.has(i)).length;
  return pool
    .filter((e) => e.id !== ex.id && !inSession.has(e.id) && effort(e) < effort(ex))
    .sort((a, b) => overlap(b) - overlap(a) || effort(a) - effort(b) || a.id.localeCompare(b.id))[0];
}
