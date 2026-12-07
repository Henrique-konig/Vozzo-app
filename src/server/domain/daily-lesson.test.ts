import { describe, expect, it } from "vitest";
import { buildDailyLesson, type DueCard } from "./daily-lesson";

const card = (itemId: string, retrievability: number, wrongCount = 0): DueCard => ({ itemId, retrievability, wrongCount, pinned: false });
const byItem = (n: number) => new Map(Array.from({ length: n }, (_, i) => [`i${i}`, [`r${i}`]]));
const news = (n: number) => Array.from({ length: n }, (_, i) => `n${i}`);

describe("buildDailyLesson", () => {
  it("mixes ~60% review and ~40% new", () => {
    const ids = buildDailyLesson({ dueCards: Array.from({ length: 20 }, (_, i) => card(`i${i}`, 0.5)), exercisesByItem: byItem(20), newExercises: news(20), minutes: 10 });
    expect(ids).toHaveLength(14);
    expect(ids.filter((i) => i.startsWith("r"))).toHaveLength(8);
    expect(ids.filter((i) => i.startsWith("n"))).toHaveLength(6);
  });

  it("prioritizes the most forgotten and the mistake notebook", () => {
    const ids = buildDailyLesson({
      dueCards: [card("i0", 0.9), card("i1", 0.2), card("i2", 0.9, 5)],
      exercisesByItem: byItem(3),
      newExercises: [],
      minutes: 5,
    });
    expect(ids.slice(0, 2).sort()).toEqual(["r1", "r2"]);
  });

  it("a word missed yesterday shows up today", () => {
    const ids = buildDailyLesson({ dueCards: [card("i7", 0.3, 1)], exercisesByItem: byItem(10), newExercises: news(20), minutes: 5 });
    expect(ids).toContain("r7");
  });

  it("fills with new content when nothing is due, and vice-versa", () => {
    expect(buildDailyLesson({ dueCards: [], exercisesByItem: new Map(), newExercises: news(30), minutes: 5 })).toHaveLength(8);
    expect(buildDailyLesson({ dueCards: Array.from({ length: 20 }, (_, i) => card(`i${i}`, 0.5)), exercisesByItem: byItem(20), newExercises: [], minutes: 5 })).toHaveLength(8);
  });

  it("never repeats an exercise", () => {
    const shared = new Map([["a", ["x"]], ["b", ["x"]]]);
    const ids = buildDailyLesson({ dueCards: [card("a", 0.1), card("b", 0.1)], exercisesByItem: shared, newExercises: ["x", "y"], minutes: 5 });
    expect(new Set(ids).size).toBe(ids.length);
  });
});
