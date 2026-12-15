import "server-only";
import { db } from "../db";
import { env } from "../env";
import { content, commonErrorsFor } from "../content";
import { normalize } from "../domain/answer-check";
import { applyCorrections, type LtMatch } from "../domain/journal";
import { courseInfo, courseLang, courseOfAccent } from "@/lib/courses";
import { analyzeImport } from "../domain/import-text";
import { scoreBest, type WordScore } from "../domain/pronunciation";
import { nextSentences } from "../domain/speaking";
import type { CefrLevel } from "../content/schema";
import { applyActivity } from "./progress";
import { addDays } from "../domain/dates";
import { LessonError } from "./lesson";
import { audioFor, wordAudio } from "../content/public";
import { todayFor } from "./user";

export const JOURNAL_XP = 10;

/**
 * D5 — free grammar check (LanguageTool public API: no key, ~20 req/min/IP).
 * The browser calls it first (CORS is open, so each user has their own quota); this is the fallback.
 */
async function languageTool(text: string, language: string): Promise<LtMatch[] | null> {
  const res = await fetch(env.LANGUAGETOOL_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ text, language, motherTongue: "pt-BR" }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const body = (await res.json().catch(() => null)) as { matches?: LtMatch[] } | null;
  return body?.matches ?? null;
}

/** `clientMatches` = LanguageTool result fetched by the browser. Only affects the learner's own feedback, never XP. */
export async function writeJournal(userId: string, courseId: string, text: string, clientMatches: LtMatch[] | null) {
  const matches = clientMatches ?? (await languageTool(text, courseInfo(courseId).languageTool));
  const grammarChecked = matches !== null;
  const { feedback: fixes, corrected } = applyCorrections(text, matches ?? []);
  // D2 — flag Brazilian-specific mistakes too (LanguageTool misses most of them).
  const catalog = commonErrorsFor(courseId);
  const plain = normalize(text, courseLang(courseId));
  const brErrors = catalog.filter((e) => e.patterns.some((p) => new RegExp(p, "i").test(plain))).map((e) => e.key);

  const { today, timezone } = await todayFor(userId);
  return db.$transaction(async (tx) => {
    const existing = await tx.journalEntry.findUnique({ where: { userId_courseId_localDate: { userId, courseId, localDate: today } }, select: { id: true } });
    const entry = await tx.journalEntry.upsert({
      where: { userId_courseId_localDate: { userId, courseId, localDate: today } },
      create: { userId, courseId, localDate: today, original: text, corrected, feedback: { fixes, brErrors, grammarChecked } },
      update: { original: text, corrected, feedback: { fixes, brErrors, grammarChecked }, rewrittenAt: new Date() },
    });
    // XP + streak only for the first entry of the day; rewrites are free practice.
    const activity = existing ? null : await applyActivity(tx, { userId, courseId, xp: JOURNAL_XP, minutes: 5, countsForStreak: true, at: new Date(), timezone, today });
    return { id: entry.id, corrected, fixes, brErrors, grammarChecked, xp: existing ? 0 : JOURNAL_XP, newAchievements: activity?.newAchievements ?? [] };
  });
}

export async function journalEntries(userId: string, courseId: string) {
  return db.journalEntry.findMany({ where: { userId, courseId }, orderBy: { localDate: "desc" }, take: 30 });
}

/** Journal totals: entries, words written and the run of consecutive days with an entry (ending today or yesterday). */
export async function journalStats(userId: string, courseId: string, today: string) {
  const all = await db.journalEntry.findMany({ where: { userId, courseId }, select: { localDate: true, original: true } });
  const days = new Set(all.map((e) => e.localDate));
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  const words = all.reduce((n, e) => n + (e.original.match(/\p{L}+/gu)?.length ?? 0), 0);
  return { entries: all.length, words, streak, writtenToday: days.has(today), days: [...days] };
}

type SpeakSentence = { key: string; itemId?: string; text: string; translation: string; words: string[]; level: CefrLevel; studied: boolean };
const pools = new Map<string, Omit<SpeakSentence, "studied">[]>();
const textKey = (t: string) => [...t].reduce((h, ch) => Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0, 2166136261).toString(36);

/** Every sentence of a course worth saying out loud: item examples (with the word they teach) and listening exercises. */
function speakPool(courseId: string) {
  let pool = pools.get(courseId);
  if (pool) return pool;
  const lang = courseLang(courseId);
  const byText = new Map<string, Omit<SpeakSentence, "studied">>();
  const add = (text: string, level: CefrLevel, itemId?: string, translation = "") => {
    if (byText.has(text) || !/\s/.test(text.trim())) return;
    byText.set(text, { key: textKey(text), itemId, text, translation, level, words: normalize(text, lang).split(" ").filter(Boolean) });
  };
  for (const i of Object.values(content.items)) if (i.id.startsWith(`${courseId}.`) && i.example) add(i.example, i.level, i.id, `${i.term} = ${i.translation}`);
  for (const e of Object.values(content.exercises))
    if (e.id.startsWith(`${courseId}.`) && (e.type === "LISTEN_TYPE" || e.type === "LISTEN_SELECT")) add(e.prompt.audioText, e.level);
  pool = [...byText.values()];
  pools.set(courseId, pool);
  return pool;
}

export const SPEAK_BATCH = 12;

/** A batch of sentences to practice speaking; call again with the keys already shown for the next one, endlessly. */
export async function speakingSentences(userId: string, courseId: string, accent: string, opts: { seen?: string[]; hardWords?: string[] } = {}) {
  const cards = await db.reviewCard.findMany({ where: { userId, itemId: { startsWith: `${courseId}.` } }, select: { itemId: true } });
  const studied = new Set(cards.map((c) => c.itemId));
  const pool = speakPool(courseId).map((s) => ({ ...s, studied: !!s.itemId && studied.has(s.itemId) }));
  return nextSentences(pool, { seen: new Set(opts.seen), hardWords: new Set(opts.hardWords), limit: SPEAK_BATCH }).map((s) => ({
    key: s.key,
    itemId: s.itemId,
    text: s.text,
    translation: s.translation,
    audioUrl: audioFor(courseId, accent, s.text),
  }));
}

/** Recent pronunciation results in one language: averages, best score and the words most often not recognized. */
export async function pronunciationStats(userId: string, lang: string) {
  const where = { userId, accent: { startsWith: `${lang}-` } };
  const [total, recent] = await Promise.all([
    db.pronunciationAttempt.count({ where }),
    db.pronunciationAttempt.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, text: true, overall: true, wordScores: true, createdAt: true } }),
  ]);
  const misses = new Map<string, number>();
  for (const a of recent) {
    for (const w of a.wordScores as WordScore[]) if (w.status === "miss" && w.word.length > 2) misses.set(w.word, (misses.get(w.word) ?? 0) + 1);
  }
  const last20 = recent.slice(0, 20);
  return {
    total,
    average: last20.length ? last20.reduce((n, a) => n + a.overall, 0) / last20.length : null,
    best: recent.length ? Math.max(...recent.map((a) => a.overall)) : null,
    hardWords: [...misses].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([word, n]) => ({ word, n })),
    recent: recent.slice(0, 6).map((a) => ({ id: a.id, text: a.text, overall: a.overall, at: a.createdAt })),
  };
}

export async function savePronunciation(userId: string, input: { text: string; heard: string[]; accent: string; itemId?: string }) {
  const r = scoreBest(input.text, input.heard, input.accent.slice(0, 2));
  await db.pronunciationAttempt.create({ data: { userId, itemId: input.itemId ?? null, text: input.text, accent: input.accent, overall: r.overall, wordScores: r.words } });
  const course = courseOfAccent(input.accent);
  // Tapping a word plays the course audio for it when that word was ever generated on its own.
  return { ...r, words: r.words.map((w) => ({ ...w, url: wordAudio(course, input.accent, w.word) })) };
}

function wordsOf(terms: string[], lang: string) {
  return new Set(terms.flatMap((t) => normalize(t, lang).split(" ")).filter(Boolean));
}

export const MAX_IMPORTS = 30;

export async function importText(userId: string, courseId: string, input: { title: string; text: string }) {
  if ((await db.importedSource.count({ where: { userId } })) >= MAX_IMPORTS) throw new LessonError(`Limite de ${MAX_IMPORTS} textos. Apague um antigo primeiro.`);
  const items = Object.values(content.items).filter((i) => i.id.startsWith(`${courseId}.`));
  const cards = await db.reviewCard.findMany({ where: { userId, itemId: { startsWith: `${courseId}.` } }, select: { itemId: true } });
  const studied = new Set(cards.map((c) => c.itemId));
  const lang = courseLang(courseId);
  const a = analyzeImport(input.text, wordsOf(items.filter((i) => studied.has(i.id)).map((i) => i.term), lang), wordsOf(items.map((i) => i.term), lang), 200, lang);
  if (!a.sentences.length) throw new LessonError("Não encontrei frases nesse texto.");
  const src = await db.importedSource.create({
    data: { userId, courseId, title: input.title, kind: "text", rawText: input.text, sentences: { sentences: a.sentences, topNew: a.topNew }, knownRatio: a.knownRatio },
  });
  return { id: src.id };
}
