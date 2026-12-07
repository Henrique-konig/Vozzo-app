import { describe, expect, it } from "vitest";
import { scorePronunciation } from "./pronunciation";

describe("scorePronunciation", () => {
  it("perfect match", () => {
    expect(scorePronunciation("Can I have a coffee, please?", "can I have a coffee please").overall).toBe(1);
  });
  it("close and missing words", () => {
    const r = scorePronunciation("I would like a sandwich", "I would like sandwic");
    expect(r.words.map((w) => w.status)).toEqual(["ok", "ok", "ok", "miss", "close"]);
    expect(r.overall).toBeCloseTo(3.5 / 5);
  });
  it("empty transcript scores zero", () => {
    expect(scorePronunciation("Hello", "").overall).toBe(0);
  });
});
