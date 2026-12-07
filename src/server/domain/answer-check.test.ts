import { describe, expect, it } from "vitest";
import type { CommonError, Exercise } from "../content/types";
import { checkAnswer, compareText, levenshtein, normalize } from "./answer-check";

const base = { id: "x", lessonId: "l", level: "A1" as const, itemIds: [] as string[], skill: "WRITING" as const, difficulty: 1, tags: ["t"], commonErrorKeys: [] as string[], tracks: [] };
const translate = (accepted: string[], extra: Partial<Exercise> = {}) =>
  ({ ...base, type: "TRANSLATE_TYPE", prompt: { text: "p" }, solution: { accepted }, ...extra }) as Exercise;

describe("normalize", () => {
  it("handles case, spaces, punctuation, apostrophes, contractions", () => {
    expect(normalize("  I’m   FINE, thanks!! ")).toBe("i am fine thanks");
    expect(normalize("I can't")).toBe(normalize("I can not"));
    expect(normalize("Don't")).toBe("do not");
  });
});

describe("compareText", () => {
  it("exact after normalization is correct", () => {
    expect(compareText("can i have a coffee please", "Can I have a coffee, please?").result).toBe("correct");
    expect(compareText("I am Ana", "I'm Ana.").result).toBe("correct");
  });
  it("small typo in a long word is almost", () => {
    const m = compareText("Can I have a cofee?", "Can I have a coffee?");
    expect(m.result).toBe("almost");
    expect(m.note).toBe("typo");
    expect(m.highlight?.find((h) => h.status === "typo")?.word).toBe("coffee");
  });
  it("typo in a short word (<4 letters) is wrong", () => {
    expect(compareText("I hav a dog", "I has a dog").result).toBe("wrong");
    expect(compareText("Can I hve", "Can I has").result).toBe("wrong");
  });
  it("wrong accent is almost", () => {
    const m = compareText("cafe con leche", "café con leche", "es");
    expect(m).toMatchObject({ result: "almost", note: "accent" });
  });
  it("too many typos is wrong", () => {
    expect(compareText("Cann I hace a cofee", "Can I have a coffee").result).toBe("wrong");
  });
  it("different word count is wrong", () => {
    expect(compareText("I have coffee", "I have a coffee").result).toBe("wrong");
  });
});

describe("levenshtein", () => {
  it("computes distance", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("abc", "abc")).toBe(0);
  });
});

describe("checkAnswer", () => {
  const catalog: CommonError[] = [
    { key: "age-have", category: "literal-translation", title: "Idade usa be", explanation: "x", wrong: ["I have 20 years"], right: ["I am 20"], patterns: ["\\bhave \\d+ years\\b"] },
  ];

  it("picks the best accepted variant", () => {
    const ex = translate(["I am 20 years old", "I am 20"]);
    expect(checkAnswer(ex, { text: "I'm 20" }).result).toBe("correct");
  });

  it("detects typical Brazilian errors on wrong answers", () => {
    const ex = translate(["I am 20 years old"], { commonErrorKeys: ["age-have"] });
    const out = checkAnswer(ex, { text: "I have 20 years" }, catalog);
    expect(out).toMatchObject({ result: "wrong", errorKey: "age-have", correctAnswer: "I am 20 years old" });
  });

  it("multiple choice by index", () => {
    const ex = { ...base, type: "MULTIPLE_CHOICE", prompt: { text: "?" }, options: ["a", "b"], solution: { index: 1 } } as Exercise;
    expect(checkAnswer(ex, { index: 1 }).result).toBe("correct");
    expect(checkAnswer(ex, { index: 0 })).toMatchObject({ result: "wrong", correctAnswer: "b" });
  });

  it("match pairs requires all pairs", () => {
    const ex = { ...base, type: "MATCH_PAIRS", prompt: { text: "" }, pairs: [["a", "1"], ["b", "2"], ["c", "3"]] } as Exercise;
    expect(checkAnswer(ex, { pairs: [["c", "3"], ["a", "1"], ["b", "2"]] }).result).toBe("correct");
    expect(checkAnswer(ex, { pairs: [["a", "2"], ["b", "1"], ["c", "3"]] }).result).toBe("wrong");
  });

  it("word bank joins tokens and does not tolerate typos", () => {
    const ex = { ...base, type: "WORD_BANK", prompt: { text: "" }, distractors: [], solution: { accepted: ["I like coffee"] } } as Exercise;
    expect(checkAnswer(ex, { tokens: ["I", "like", "coffee"] }).result).toBe("correct");
    expect(checkAnswer(ex, { tokens: ["I", "likes", "coffee"] }).result).toBe("wrong");
  });

  it("fill-blank chips are exact (picking 'get' for 'gets' is wrong), typed fill-blank tolerates typos", () => {
    const chips = { ...base, type: "FILL_BLANK", prompt: { text: "He ___ up." }, options: ["gets", "get"], solution: { accepted: ["gets"] } } as Exercise;
    expect(checkAnswer(chips, { text: "gets" }).result).toBe("correct");
    expect(checkAnswer(chips, { text: "get" }).result).toBe("wrong");
    const typed = { ...base, type: "FILL_BLANK", prompt: { text: "I like ___." }, solution: { accepted: ["chocolate"] } } as Exercise;
    expect(checkAnswer(typed, { text: "chocolat" }).result).toBe("almost");
  });

  it("fill-blank common errors are detected in the whole sentence, not the chip alone", () => {
    const cat = [
      { key: "subject-omitted", patterns: ["^(am|is|are)\\b"] },
      { key: "if-will", patterns: ["\\bif (i|you|he|she|it|we|they) will\\b"] },
    ] as CommonError[];
    const ex = { ...base, type: "FILL_BLANK", prompt: { text: "If she ___ late, we will miss the bus." }, options: ["is", "will be"], solution: { accepted: ["is"] } } as Exercise;
    expect(checkAnswer(ex, { text: "will be" }, cat).errorKey).toBe("if-will");
    const shoes = { ...base, type: "FILL_BLANK", prompt: { text: "These shoes ___ made in Italy." }, options: ["are", "is"], solution: { accepted: ["are"] } } as Exercise;
    expect(checkAnswer(shoes, { text: "is" }, cat).errorKey).toBeUndefined();
  });

  it("empty answer is wrong", () => {
    expect(checkAnswer(translate(["Hi"]), { text: "  " }).result).toBe("wrong");
  });
});
