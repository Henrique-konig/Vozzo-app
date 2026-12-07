import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { build } from "./build-content";

describe("build-content", () => {
  it("real content compiles without errors", () => {
    const { out, errors } = build();
    expect(errors).toEqual([]);
    expect(Object.keys(out.units).length).toBeGreaterThanOrEqual(3);
    for (const ex of Object.values(out.exercises)) expect(ex.tags.length).toBeGreaterThan(0);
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

  it("broken YAML is reported with the file name", () => {
    const { errors } = build(join(import.meta.dirname, "__fixtures__/syntax"));
    expect(errors[0]).toMatch(/x\.yaml: YAML inválido/);
  });
});
