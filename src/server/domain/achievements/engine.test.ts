import { describe, expect, it } from "vitest";
import { achievements } from "../../../../content/achievements";
import { evaluate, type Stats } from "./engine";

const stats = (p: Partial<Stats> = {}): Stats => ({
  streak: 0, totalXp: 0, lessonsCompleted: 0, perfectLessons: 0, highestLevel: "A1", wordsMastered: 0, bestExamScore: 0,
  examsTaken: 0, localHour: 12, followers: 0, following: 0, daysAway: 0, courses: 1, reviewsDone: 0, journalEntries: 0, ...p,
});

const unlockedIds = (s: Stats, already = new Set<string>()) => evaluate(achievements, s, already).filter((e) => e.unlocked).map((e) => e.id);

describe("achievements", () => {
  it("ids are unique and there are ~40", () => {
    const ids = achievements.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(40);
  });
  it("first lesson unlocks first flame and lessons-1", () => {
    expect(unlockedIds(stats({ streak: 1, lessonsCompleted: 1 }))).toEqual(expect.arrayContaining(["streak-1", "lessons-1"]));
  });
  it("owl at 23h, early bird at 5h, not at noon", () => {
    expect(unlockedIds(stats({ localHour: 23 }))).toContain("owl");
    expect(unlockedIds(stats({ localHour: 5 }))).toContain("early-bird");
    expect(unlockedIds(stats())).not.toContain("owl");
  });
  it("phoenix after 30 days away", () => {
    expect(unlockedIds(stats({ daysAway: 31 }))).toEqual(expect.arrayContaining(["phoenix", "comeback-7"]));
  });
  it("level and exam rules", () => {
    expect(unlockedIds(stats({ highestLevel: "B1" }))).toEqual(expect.arrayContaining(["level-a2", "level-b1"]));
    expect(unlockedIds(stats({ bestExamScore: 1, examsTaken: 1 }))).toEqual(expect.arrayContaining(["exam-100", "exam-80", "exam-1"]));
  });
  it("skips already unlocked and reports capped progress", () => {
    const ev = evaluate(achievements, stats({ streak: 5 }), new Set(["streak-1"]));
    expect(ev.find((e) => e.id === "streak-1")).toBeUndefined();
    expect(ev.find((e) => e.id === "streak-7")).toMatchObject({ progress: 5, unlocked: false });
  });
});
