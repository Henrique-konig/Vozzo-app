import type { CommonError, Exercise } from "../content/types";

export type AnswerResult = "correct" | "almost" | "wrong";

/**
 * Display order of a choice exercise's options: shown[i] = options[order[i]].
 * Seeded by the exercise id, so the server can grade the shown index without
 * ever sending the original positions (content lists the right answer first).
 */
export function optionOrder(exerciseId: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of exerciseId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Option text the user picked, from the index they saw. */
export function pickedOption(ex: Exercise, shownIndex: number): string | undefined {
  if (ex.type !== "MULTIPLE_CHOICE" && ex.type !== "LISTEN_SELECT") return undefined;
  return ex.options[optionOrder(ex.id, ex.options.length)[shownIndex]];
}
export type Answer = { text?: string; tokens?: string[]; index?: number; pairs?: [string, string][] };
export type HighlightToken = { word: string; status: "ok" | "typo" | "accent" };
export type CheckOutcome = {
  result: AnswerResult;
  correctAnswer: string;
  highlight?: HighlightToken[];
  note?: "accent" | "typo" | "case";
  errorKey?: string;
};

const EN_CONTRACTIONS: Record<string, string> = {
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are",
  "he's": "he is", "she's": "she is", "it's": "it is", "that's": "that is", "what's": "what is",
  "there's": "there is", "here's": "here is", "where's": "where is", "who's": "who is", "how's": "how is",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "i'll": "i will", "you'll": "you will", "he'll": "he will", "she'll": "she will", "we'll": "we will", "they'll": "they will", "it'll": "it will",
  "i'd": "i would", "you'd": "you would", "he'd": "he would", "she'd": "she would", "we'd": "we would", "they'd": "they would",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "isn't": "is not", "aren't": "are not",
  "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not",
  "can't": "cannot", "couldn't": "could not", "won't": "will not", "wouldn't": "would not",
  "shouldn't": "should not", "mustn't": "must not", "let's": "let us",
};

const stripAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
/** "schön" typed as "schoen" (no umlaut key): treated like a missing accent. */
const deTranslit = (s: string) => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");

/** Case, spaces, punctuation, typographic apostrophes, contractions. Keeps accents. `keepCase` only for German noun checks. */
export function normalize(input: string, lang = "en", keepCase = false): string {
  let s = input.normalize("NFC");
  if (!keepCase) s = s.toLowerCase();
  s = s
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”«»"„]/g, "")
    .replace(/[.,!?;:¡¿…()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (lang === "de") {
    // ß = ss (Swiss spelling, keyboards without ß); "geht's" = "geht es".
    s = s.replace(/ß/g, "ss").replace(/(\p{L})'s\b/gu, "$1 es");
  }
  if (lang === "en") {
    s = s
      .split(" ")
      .map((w) => EN_CONTRACTIONS[w] ?? w)
      .join(" ")
      .replace(/\bcan not\b/g, "cannot");
  }
  return s;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

type Match = { result: AnswerResult; highlight?: HighlightToken[]; note?: "accent" | "typo" | "case" };

/** Compare a typed text with one accepted answer. */
export function compareText(user: string, accepted: string, lang = "en"): Match {
  const u = normalize(user, lang);
  const a = normalize(accepted, lang);
  if (u === a) return lang === "de" ? germanCase(user, accepted) : { result: "correct" };

  const uw = u.split(" ");
  const aw = a.split(" ");
  if (uw.length !== aw.length) return { result: "wrong" };

  let typos = 0;
  const highlight: HighlightToken[] = [];
  for (let i = 0; i < aw.length; i++) {
    if (uw[i] === aw[i]) {
      highlight.push({ word: aw[i], status: "ok" });
    } else if (stripAccents(uw[i]) === stripAccents(aw[i]) || (lang === "de" && deTranslit(uw[i]) === deTranslit(aw[i]))) {
      highlight.push({ word: aw[i], status: "accent" });
    } else if (aw[i].length >= 4 && levenshtein(stripAccents(uw[i]), stripAccents(aw[i])) <= 1) {
      typos++;
      highlight.push({ word: aw[i], status: "typo" });
    } else {
      return { result: "wrong" };
    }
  }
  const maxTypos = Math.max(1, Math.floor(aw.length / 4));
  if (typos > maxTypos) return { result: "wrong" };
  return { result: "almost", highlight, note: typos > 0 ? "typo" : "accent" };
}

/** German capitalizes every noun: right words with wrong capitals are "almost" (sentence start ignored). */
function germanCase(user: string, accepted: string): Match {
  const uw = normalize(user, "de", true).split(" ");
  const aw = normalize(accepted, "de", true).split(" ");
  const wrong = aw.map((w, i) => i > 0 && w !== uw[i]);
  if (!wrong.some(Boolean)) return { result: "correct" };
  return { result: "almost", note: "case", highlight: aw.map((w, i) => ({ word: w, status: wrong[i] ? "typo" : "ok" })) };
}

const rank: Record<AnswerResult, number> = { correct: 2, almost: 1, wrong: 0 };

export function detectCommonError(answer: string, catalog: CommonError[], preferredKeys: string[] = [], lang = "en"): string | undefined {
  const text = normalize(answer, lang);
  const ordered = [...catalog].sort((x, y) => Number(preferredKeys.includes(y.key)) - Number(preferredKeys.includes(x.key)));
  for (const e of ordered) {
    if (e.patterns.some((p) => new RegExp(p, "i").test(text))) return e.key;
  }
  return undefined;
}

/** Display string of the expected answer (first accepted / chosen option). */
export function expectedAnswer(ex: Exercise): string {
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
    case "LISTEN_SELECT":
      return ex.options[ex.solution.index];
    case "MATCH_PAIRS":
      return ex.pairs.map(([a, b]) => `${a} = ${b}`).join(" · ");
    default:
      return ex.solution.accepted[0];
  }
}

export function checkAnswer(ex: Exercise, answer: Answer, catalog: CommonError[] = [], lang = "en"): CheckOutcome {
  const correctAnswer = expectedAnswer(ex);
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
    case "LISTEN_SELECT":
      return { result: answer.index !== undefined && optionOrder(ex.id, ex.options.length)[answer.index] === ex.solution.index ? "correct" : "wrong", correctAnswer };
    case "MATCH_PAIRS": {
      const want = new Set(ex.pairs.map(([a, b]) => `${a}\u0000${b}`));
      const got = answer.pairs ?? [];
      const ok = got.length === want.size && got.every(([a, b]) => want.has(`${a}\u0000${b}`));
      return { result: ok ? "correct" : "wrong", correctAnswer };
    }
    default: {
      const typed = ex.type === "WORD_BANK" ? (answer.tokens ?? []).join(" ") : (answer.text ?? "");
      if (!typed.trim()) return { result: "wrong", correctAnswer };
      let best: Match & { accepted: string } = { result: "wrong", accepted: correctAnswer };
      for (const acc of ex.solution.accepted) {
        const m = compareText(typed, acc, lang);
        if (rank[m.result] > rank[best.result]) best = { ...m, accepted: acc };
        if (best.result === "correct") break;
      }
      // Picked (not typed) answers are exact: word bank tokens and fill-blank chips. A near-miss there is a real mistake.
      const picked = ex.type === "WORD_BANK" || (ex.type === "FILL_BLANK" && !!ex.options?.length);
      if (picked && best.result === "almost") best = { result: "wrong", accepted: correctAnswer };
      // Catalog patterns describe sentences, so a fill-blank answer is checked inside its sentence.
      const sentence = ex.type === "FILL_BLANK" ? ex.prompt.text.replace("___", typed) : typed;
      const errorKey = best.result === "wrong" ? detectCommonError(sentence, catalog, ex.commonErrorKeys, lang) : undefined;
      return { result: best.result, correctAnswer: best.accepted, highlight: best.highlight, note: best.note, errorKey };
    }
  }
}
