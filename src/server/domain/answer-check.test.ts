import { describe, expect, it } from "vitest";
import type { CommonError, Exercise } from "../content/types";
import { checkAnswer, compareText, levenshtein, nearMiss, normalize, optionOrder, pickedOption } from "./answer-check";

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

  it("multiple choice is graded by the index the user saw (options are reordered per exercise)", () => {
    const ex = { ...base, type: "MULTIPLE_CHOICE", prompt: { text: "?" }, options: ["a", "b", "c"], solution: { index: 1 } } as Exercise;
    const shownRight = optionOrder(ex.id, 3).indexOf(1);
    expect(checkAnswer(ex, { index: shownRight }).result).toBe("correct");
    expect(checkAnswer(ex, { index: (shownRight + 1) % 3 })).toMatchObject({ result: "wrong", correctAnswer: "b" });
    expect(pickedOption(ex, shownRight)).toBe("b");
  });

  it("the right answer is not always shown in the same position", () => {
    const firstShown = Array.from({ length: 60 }, (_, i) => optionOrder(`pt-en.A1.u01.l01.e${i}`, 3).indexOf(0));
    for (const pos of [0, 1, 2]) expect(firstShown.filter((p) => p === pos).length).toBeGreaterThan(8);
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

describe("German", () => {
  it("ß and ss are the same; 's is es", () => {
    expect(normalize("Die Straße ist lang.", "de")).toBe("die strasse ist lang");
    expect(normalize("Wie geht's?", "de")).toBe("wie geht es");
    expect(compareText("Ich wohne in der Strasse", "Ich wohne in der Straße", "de").result).toBe("correct");
  });
  it("missing umlaut, or ae/oe/ue, is almost (accent)", () => {
    expect(compareText("Das ist schoen", "Das ist schön", "de")).toMatchObject({ result: "almost", note: "accent" });
    expect(compareText("Das ist schon", "Das ist schön", "de")).toMatchObject({ result: "almost", note: "accent" });
    expect(compareText("Das ist schoen", "Das ist schön", "en").result).not.toBe("correct");
  });
  it("nouns need a capital letter (sentence start does not matter)", () => {
    expect(compareText("ich habe einen hund", "Ich habe einen Hund", "de")).toMatchObject({ result: "almost", note: "case" });
    expect(compareText("ich habe einen Hund", "Ich habe einen Hund", "de").result).toBe("correct");
    expect(compareText("ich habe einen hund", "Ich habe einen Hund", "en").result).toBe("correct");
  });
  it("English contractions are not expanded in German", () => {
    expect(normalize("I'm", "de")).toBe("i'm");
  });
});

describe("forgiving slips", () => {
  it("a forgotten apostrophe is punctuation", () => {
    expect(compareText("I dont like it", "I don't like it").result).toBe("correct");
    expect(compareText("Im tired", "I'm tired").result).toBe("correct");
    expect(compareText("I cant go", "I can't go").result).toBe("correct");
    expect(compareText("Its cold", "It's cold").result).toBe("wrong"); // "its" is a word
  });
  it("swapped neighbour letters in a short word is a typo", () => {
    expect(compareText("teh book is red", "the book is red")).toMatchObject({ result: "almost", note: "typo" });
  });
  it("spaces and hyphens", () => {
    expect(checkAnswer(translate(["I am twenty-five"]), { text: "I am twenty five" }).result).toBe("correct");
    expect(checkAnswer(translate(["Good morning"]), { text: "Goodmorning" })).toMatchObject({ result: "almost", note: "typo" });
  });
  it("another accepted answer is right and shows the main one", () => {
    const ex = translate(["I'm 25 years old.", "I am twenty-five."]);
    expect(checkAnswer(ex, { text: "I am twenty five" })).toMatchObject({ result: "correct", alternative: "I'm 25 years old." });
    expect(checkAnswer(ex, { text: "i am 25 years old" }).alternative).toBeUndefined();
  });
});

describe("near miss", () => {
  it("one word missing, extra or swapped is still wrong, with the word marked", () => {
    const ex = translate(["I would like a coffee"]);
    expect(checkAnswer(ex, { text: "I would like coffee" })).toMatchObject({ result: "wrong", near: "missing" });
    expect(checkAnswer(ex, { text: "I would like a coffee" }).near).toBeUndefined();
    expect(checkAnswer(ex, { text: "I would like the coffee" })).toMatchObject({ result: "wrong", near: "swapped" });
    expect(checkAnswer(ex, { text: "I would really like a coffee" })).toMatchObject({ result: "wrong", near: "extra" });
    expect(checkAnswer(ex, { text: "She wants some tea" }).near).toBeUndefined();
    expect(nearMiss("I would like coffee", "I would like a coffee")?.highlight.find((h) => h.status === "wrong")?.word).toBe("a");
  });
  it("short answers are never near misses", () => {
    expect(nearMiss("a cat", "the cat")).toBeUndefined();
  });
});
