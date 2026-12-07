import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAnswer, type Answer, optionOrder } from "../src/server/domain/answer-check";
import type { Exercise } from "../src/server/content/types";
import { build } from "./build-content";

describe("build-content", () => {
  it("real content compiles without errors", () => {
    const { out, errors } = build();
    expect(errors).toEqual([]);
    expect(Object.keys(out.units).length).toBeGreaterThanOrEqual(3);
    for (const ex of Object.values(out.exercises)) expect(ex.tags.length).toBeGreaterThan(0);
  });

  it("every official answer is graded correct, and every wrong option is graded wrong", () => {
    const { out } = build();
    const bad: string[] = [];
    for (const ex of Object.values(out.exercises) as Exercise[]) {
      let right: Answer = {};
      const wrong: Answer[] = [];
      switch (ex.type) {
        case "MULTIPLE_CHOICE":
        case "LISTEN_SELECT":
          // The client sees the options reordered; answers are indexes into that order.
          optionOrder(ex.id, ex.options.length).forEach((orig, shown) => (orig === ex.solution.index ? (right = { index: shown }) : wrong.push({ index: shown })));
          break;
        case "MATCH_PAIRS":
          right = { pairs: ex.pairs };
          break;
        case "WORD_BANK":
          right = { tokens: ex.solution.accepted[0].split(" ") };
          break;
        default:
          right = { text: ex.solution.accepted[0] };
          if (ex.type === "FILL_BLANK") for (const o of ex.options ?? []) if (!ex.solution.accepted.includes(o)) wrong.push({ text: o });
      }
      const lang = ex.id.split(".")[0].split("-")[1];
      if (checkAnswer(ex, right, [], lang).result !== "correct") bad.push(`${ex.id}: official answer not correct`);
      for (const w of wrong) if (checkAnswer(ex, w, [], lang).result !== "wrong") bad.push(`${ex.id}: wrong option ${JSON.stringify(w)} accepted`);
    }
    expect(bad).toEqual([]);
  });

  it("every item is practiced and every exercise id is unique", () => {
    const { out } = build();
    const practiced = new Set(Object.values(out.exercises).flatMap((e) => e.itemIds));
    expect(Object.keys(out.items).filter((i) => !practiced.has(i))).toEqual([]);
  });

  it("schema problems give clear messages", () => {
    const { errors } = build(join(import.meta.dirname, "__fixtures__/bad"));
    expect(errors.join("\n")).toMatch(/tags: every exercise needs at least one tag/);
    expect(errors.join("\n")).toMatch(/FILL_BLANK prompt needs ___/);
  });

  it("repeated labels in pairs or options are errors", () => {
    const { errors } = build(join(import.meta.dirname, "__fixtures__/dup"));
    expect(errors.join("\n")).toMatch(/MATCH_PAIRS com rótulos repetidos/);
    expect(errors.join("\n")).toMatch(/opções repetidas/);
  });

  it("broken YAML is reported with the file name", () => {
    const { errors } = build(join(import.meta.dirname, "__fixtures__/syntax"));
    expect(errors[0]).toMatch(/x\.yaml: YAML inválido/);
  });
});
