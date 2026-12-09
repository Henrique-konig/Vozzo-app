import { describe, expect, it } from "vitest";
import type { Exercise } from "../content/types";
import { easierExercise, effort } from "./swap";

const ex = (id: string, type: Exercise["type"], difficulty: number, itemIds: string[] = []) => ({ id, type, difficulty, itemIds }) as unknown as Exercise;

describe("easierExercise", () => {
  const hard = ex("h", "TRANSLATE_TYPE", 3, ["coffee"]);
  it("prefers an easier one with the same words", () => {
    const pool = [ex("a", "MULTIPLE_CHOICE", 1, ["tea"]), ex("b", "WORD_BANK", 2, ["coffee"]), hard];
    expect(easierExercise(hard, pool, new Set(["h"]))?.id).toBe("b");
  });
  it("falls back to the easiest when no words match", () => {
    const pool = [ex("a", "WORD_BANK", 2, ["tea"]), ex("b", "MULTIPLE_CHOICE", 1, ["milk"])];
    expect(easierExercise(hard, pool, new Set())?.id).toBe("b");
  });
  it("never picks one already in the session or not easier", () => {
    const pool = [ex("a", "MULTIPLE_CHOICE", 1, ["coffee"]), ex("b", "TRANSLATE_TYPE", 4, ["coffee"])];
    expect(easierExercise(hard, pool, new Set(["a"]))).toBeUndefined();
  });
  it("typing is harder than choosing at the same difficulty", () => {
    expect(effort(ex("x", "TRANSLATE_TYPE", 2))).toBeGreaterThan(effort(ex("y", "MULTIPLE_CHOICE", 2)));
  });
});
