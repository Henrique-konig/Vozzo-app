import { describe, expect, it } from "vitest";
import { cappedReviewXp, isSuspicious, lessonXp, type ScoredAnswer } from "./xp";

const a = (result: ScoredAnswer["result"], firstTry = true, suspicious = false): ScoredAnswer => ({ exerciseId: Math.random().toString(), result, firstTry, suspicious });

describe("lessonXp", () => {
  it("perfect lesson of 10: base + 10 + perfect + 2 combos", () => {
    const xp = lessonXp(Array.from({ length: 10 }, () => a("correct")));
    expect(xp).toMatchObject({ base: 10, firstTry: 10, perfect: 5, combo: 4, total: 29, isPerfect: true, accuracy: 1 });
  });
  it("errors reduce XP; retries do not count", () => {
    const xp = lessonXp([a("correct"), a("wrong"), a("correct", false), a("almost")]);
    expect(xp).toMatchObject({ firstTry: 2, perfect: 0, isPerfect: false, total: 12 });
    expect(xp.accuracy).toBeCloseTo(2 / 3);
  });
  it("suspicious answers earn nothing", () => {
    expect(lessonXp([a("correct", true, true), a("correct", true, true)]).total).toBe(0);
  });
  it("a hinted right answer keeps accuracy but loses first-try XP, combo and perfect", () => {
    const xp = lessonXp([...Array.from({ length: 4 }, () => a("correct")), { ...a("correct"), hinted: true }]);
    expect(xp).toMatchObject({ firstTry: 4, combo: 0, perfect: 0, isPerfect: false, accuracy: 1, total: 14 });
  });
});

describe("misc", () => {
  it("flags impossible typing time", () => {
    expect(isSuspicious("TRANSLATE_TYPE", 200)).toBe(true);
    expect(isSuspicious("MULTIPLE_CHOICE", 200)).toBe(false);
  });
  it("caps review XP", () => {
    expect(cappedReviewXp(20, 40)).toBe(10);
    expect(cappedReviewXp(20, 60)).toBe(0);
  });
});
