import { describe, expect, it } from "vitest";
import { analyzeImport, splitSentences } from "./import-text";

describe("import", () => {
  it("splits sentences", () => {
    expect(splitSentences("Hello there. How are you?  I'm fine!")).toEqual(["Hello there.", "How are you?", "I'm fine!"]);
  });
  it("classifies words and computes known ratio", () => {
    const r = analyzeImport("Hello coffee. Hello friend, nice coffee.", new Set(["hello", "coffee"]), new Set(["friend"]));
    expect(r.knownRatio).toBeCloseTo(4 / 6);
    expect(r.sentences[1].unknown).toEqual(["friend", "nice"]);
    expect(r.topNew).toEqual([{ word: "nice", count: 1 }]);
  });
});
