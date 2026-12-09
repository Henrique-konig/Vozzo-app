import { describe, expect, it } from "vitest";
import { scoreBest, scorePronunciation } from "./pronunciation";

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

describe("scoreBest", () => {
  it("keeps the recognizer guess closest to the target", () => {
    const r = scoreBest("I'm thirty years old", ["I'm dirty years old", "I'm thirty years old"]);
    expect(r).toMatchObject({ heard: "I'm thirty years old", overall: 1 });
  });
  it("no guesses scores zero", () => {
    expect(scoreBest("Hello", []).overall).toBe(0);
  });
});
