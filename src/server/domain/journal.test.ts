import { describe, expect, it } from "vitest";
import { applyCorrections } from "./journal";

const m = (offset: number, length: number, to?: string) => ({ offset, length, message: "msg", replacements: to ? [{ value: to }] : [] });

describe("applyCorrections", () => {
  it("applies replacements in order", () => {
    const r = applyCorrections("I has a cat and he are nice", [m(19, 3, "is"), m(2, 3, "have")]);
    expect(r.corrected).toBe("I have a cat and he is nice");
    expect(r.feedback.map((f) => f.from)).toEqual(["has", "are"]);
  });
  it("keeps text when there is no replacement and skips overlaps", () => {
    const r = applyCorrections("abc def", [m(0, 3), m(1, 4, "x")]);
    expect(r.corrected).toBe("abc def");
    expect(r.feedback).toHaveLength(1);
  });
  it("ignores out-of-range matches", () => {
    expect(applyCorrections("hi", [m(5, 2, "x")]).corrected).toBe("hi");
  });
});
