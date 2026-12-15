import { describe, expect, it } from "vitest";
import { nextSentences, type SpeakCandidate } from "./speaking";

const c = (key: string, words: string[], level: SpeakCandidate["level"] = "A1", studied = false): SpeakCandidate => ({ key, words, level, studied });
const pool = [c("b2", ["later"], "B2"), c("a1", ["hello"]), c("st", ["coffee"], "A2", true), c("hard", ["three", "trees"], "B1")];

describe("nextSentences", () => {
  it("hard words first, then studied, then by level", () => {
    const r = nextSentences(pool, { seen: new Set(), hardWords: new Set(["three"]), limit: 4 });
    expect(r.map((s) => s.key)).toEqual(["hard", "st", "a1", "b2"]);
  });
  it("skips what was seen and starts over when the pool runs out", () => {
    expect(nextSentences(pool, { seen: new Set(["hard", "st"]), hardWords: new Set(["three"]), limit: 3 }).map((s) => s.key)).toEqual(["a1", "b2", "hard"]);
    expect(nextSentences(pool, { seen: new Set(pool.map((p) => p.key)), hardWords: new Set(), limit: 2 })).toHaveLength(2);
  });
});
