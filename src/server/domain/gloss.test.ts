import { describe, expect, it } from "vitest";
import { glossKey, promptSegments, splitWords, tappableWords } from "@/lib/gloss";
import { lookupGloss, type Glossary } from "./gloss";

const g: Glossary = { toPt: { wir: "nós", "teacher": "professor", no: "não" }, fromPt: { nós: "wir", no: "im / in der" } };

describe("gloss", () => {
  it("normalizes keys", () => {
    expect(glossKey("¿Wir,")).toBe("wir");
    expect(glossKey("Don’t")).toBe("don't");
  });

  it("tries the preferred side first, then the other", () => {
    expect(lookupGloss(g, "No", "target")).toEqual({ word: "no", gloss: "não", side: "target" });
    expect(lookupGloss(g, "no", "pt")).toEqual({ word: "no", gloss: "im / in der", side: "pt" });
    expect(lookupGloss(g, "Nós", "target")?.gloss).toBe("wir");
    expect(lookupGloss(g, "teacher's", "target")?.gloss).toBe("professor");
    expect(lookupGloss(g, "xyz", "pt")).toBeUndefined();
    expect(lookupGloss(g, "constructor", "target")).toBeUndefined();
  });

  it("splits prompts by language", () => {
    expect(promptSegments("TRANSLATE_TYPE", "Eu tenho dois irmãos.")).toEqual([{ text: "Eu tenho dois irmãos.", side: "pt" }]);
    expect(promptSegments("FILL_BLANK", "El muro tiene ___ de ancho. (largura)")).toEqual([
      { text: "El muro tiene ___ de ancho. ", side: "target" },
      { text: "(largura)", side: null },
    ]);
    expect(promptSegments("MULTIPLE_CHOICE", "'Andamio' é…")).toEqual([
      { text: "'Andamio'", side: "target" },
      { text: " é…", side: null },
    ]);
    expect(promptSegments("MULTIPLE_CHOICE", "Qual está certa?")).toEqual([{ text: "Qual está certa?", side: null }]);
    expect(tappableWords("MULTIPLE_CHOICE", 'Como se diz "olá"?')).toEqual([{ word: "olá", side: "target" }]);
  });

  it("splits words keeping apostrophes and hyphens", () => {
    expect(splitWords("I'm a Science-Fiction fan.").filter((p) => p.word).map((p) => p.text)).toEqual(["I'm", "a", "Science-Fiction", "fan"]);
  });
});
