import { describe, expect, it } from "vitest";
import { unlockState, type PathLesson } from "./unlock";

const path: PathLesson[] = [
  { id: "a1-1", level: "A1" },
  { id: "a1-2", level: "A1" },
  { id: "a2-1", level: "A2" },
  { id: "a2-2", level: "A2" },
];

describe("unlockState", () => {
  it("A1 learner: strictly linear", () => {
    const s = unlockState(path, new Set(["a1-1"]), "A1");
    expect([...s.unlocked]).toEqual(["a1-1", "a1-2"]);
    expect(s.current).toBe("a1-2");
  });
  it("A2 learner: lower levels free, starts at the first A2 lesson", () => {
    const s = unlockState(path, new Set(), "A2");
    expect([...s.unlocked]).toEqual(["a1-1", "a1-2", "a2-1"]);
    expect(s.current).toBe("a2-1");
  });
  it("A2 learner who finished A2 goes back to pending A1", () => {
    const s = unlockState(path, new Set(["a2-1", "a2-2"]), "A2");
    expect(s.current).toBe("a1-1");
  });
  it("everything done: no current", () => {
    expect(unlockState(path, new Set(path.map((l) => l.id)), "A1").current).toBeUndefined();
  });
});
