import { CEFR, type CefrLevel } from "../content/schema";
import { describe, expect, it } from "vitest";
import type { Skill } from "../content/schema";
import { buildWeeklyExam, gradeExam, placementNext, type ExamAnswer, type PoolExercise } from "./exam";

const SK: Skill[] = ["VOCABULARY", "GRAMMAR", "LISTENING", "WRITING"];
const pool = (prefix: string, n: number, level: PoolExercise["level"] = "A1") =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, level, skill: SK[i % SK.length] }));

describe("buildWeeklyExam", () => {
  it("uses 20% from the level above and no repeats", () => {
    const ids = buildWeeklyExam({ studiedThisWeek: pool("w", 20), studiedBefore: pool("b", 40), aboveLevel: pool("a", 20, "A2") });
    expect(ids).toHaveLength(24);
    expect(new Set(ids).size).toBe(24);
    expect(ids.filter((i) => i.startsWith("a"))).toHaveLength(5);
  });
  it("works without content above (only A1 exists)", () => {
    const ids = buildWeeklyExam({ studiedThisWeek: pool("w", 10), studiedBefore: pool("b", 30), aboveLevel: [] });
    expect(ids).toHaveLength(24);
  });
});

describe("gradeExam", () => {
  const ans = (n: number, ok: number, level: ExamAnswer["level"] = "A1"): ExamAnswer[] =>
    Array.from({ length: n }, (_, i) => ({ exerciseId: `${level}${i}`, level, skill: SK[i % 4], result: i < ok ? "correct" : "wrong" }));

  it("per-skill scores and total", () => {
    const r = gradeExam(ans(8, 4), "A1");
    expect(r.score).toBe(0.5);
    expect(Object.keys(r.skillScores)).toHaveLength(4);
  });
  it("levels up when strong at level and above", () => {
    expect(gradeExam([...ans(19, 18), ...ans(5, 4, "A2")], "A1").levelAfter).toBe("A2");
  });
  it("stays when weak above", () => {
    expect(gradeExam([...ans(19, 18), ...ans(5, 1, "A2")], "A1").levelAfter).toBe("A1");
  });
  it("can go down when very weak at level", () => {
    expect(gradeExam(ans(20, 2, "A2"), "A2").levelAfter).toBe("A1");
  });
  it("almost counts 75%", () => {
    expect(gradeExam([{ exerciseId: "x", level: "A1", skill: "WRITING", result: "almost" }], "A1").score).toBe(0.75);
  });
});

describe("placementNext", () => {
  const answers = (level: CefrLevel, ok: number) => Array.from({ length: 5 }, (_, i) => ({ level, correct: i < ok }));
  it("asks 5 questions per level", () => {
    expect(placementNext({ level: "A1", answers: [] }, ["A1", "A2"])).toEqual({ done: false, level: "A1" });
  });
  it("goes up after passing", () => {
    expect(placementNext({ level: "A1", answers: answers("A1", 5) }, ["A1", "A2"])).toEqual({ done: false, level: "A2" });
  });
  it("stops at the level when failing", () => {
    expect(placementNext({ level: "A1", answers: answers("A1", 2) }, ["A1", "A2"])).toEqual({ done: true, estimated: "A1" });
  });
  it("passing A1 then failing A2 places at A2 (the level to study next)", () => {
    const s = { level: "A2" as const, answers: [...answers("A1", 5), ...answers("A2", 1)] };
    expect(placementNext(s, ["A1", "A2"])).toEqual({ done: true, estimated: "A2" });
  });
  it("a perfect run walks every level up to C2", () => {
    const all = [...CEFR];
    let s: { level: CefrLevel; answers: { level: CefrLevel; correct: boolean }[] } = { level: "A1", answers: [] };
    for (let step = placementNext(s, all); !step.done; step = placementNext(s, all)) s = { level: step.level, answers: [...s.answers, { level: step.level, correct: true }] };
    expect(placementNext(s, all)).toEqual({ done: true, estimated: "C2" });
  });
  it("stops at the highest level with content", () => {
    expect(placementNext({ level: "A1", answers: answers("A1", 5) }, ["A1"])).toEqual({ done: true, estimated: "A1" });
  });
});
