/**
 * content/ (YAML) → src/generated/content.json
 * Validates with Zod and cross-checks; exits 1 with clear messages on any problem.
 * Usage: npm run content:build [-- --include-drafts]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { CEFR, commonErrorFileSchema, unitFileSchema, type CommonError } from "../src/server/content/schema";
import type { CompiledContent, Exercise, LearningItem } from "../src/server/content/types";
import { audioHash, detectItems, slug, targetTexts } from "./content-lib";
import { glossKey } from "../src/lib/gloss";

const ROOT = join(import.meta.dirname, "..");
const DEFAULT_CONTENT = join(ROOT, "content");
const OUT = join(ROOT, "src/generated/content.json");
const includeDrafts = process.argv.includes("--include-drafts");

let errors: string[] = [];
let warnings: string[] = [];
const fail = (file: string, msg: string) => errors.push(`✗ ${relative(ROOT, file)}: ${msg}`);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".yaml") || p.endsWith(".yml") ? [p] : [];
  });
}

function load<T>(file: string, schema: z.ZodType<T>): T | null {
  let raw: unknown;
  try {
    raw = parse(readFileSync(file, "utf8"));
  } catch (e) {
    fail(file, `YAML inválido — ${(e as Error).message.split("\n")[0]}`);
    return null;
  }
  const r = schema.safeParse(raw);
  if (!r.success) {
    for (const i of r.error.issues) fail(file, `${i.path.join(".") || "(raiz)"}: ${i.message}`);
    return null;
  }
  return r.data;
}

export function build(CONTENT = DEFAULT_CONTENT): { out: CompiledContent; errors: string[]; warnings: string[] } {
  errors = [];
  warnings = [];
  const out: CompiledContent = { version: "", courses: {}, units: {}, lessons: {}, exercises: {}, items: {}, commonErrors: {}, audio: {}, glossary: {} };

  // Common errors (D2)
  for (const file of existsSync(join(CONTENT, "common-errors")) ? walk(join(CONTENT, "common-errors")) : []) {
    const data = load(file, commonErrorFileSchema);
    if (!data) continue;
    const seen = new Set<string>();
    for (const e of data.errors) {
      if (seen.has(e.key)) fail(file, `erro comum duplicado: ${e.key}`);
      seen.add(e.key);
      for (const p of e.patterns) {
        try {
          new RegExp(p, "i");
        } catch {
          fail(file, `${e.key}: regex inválida ${p}`);
        }
      }
    }
    out.commonErrors[data.course] = data.errors as CommonError[];
  }

  const unitFiles = walk(CONTENT).filter((f) => !f.includes(`${join(CONTENT, "common-errors")}`) && !f.includes(`${join(CONTENT, "glossary")}`));
  for (const file of unitFiles.sort()) {
    const u = load(file, unitFileSchema);
    if (!u) continue;
    if (u.status !== "reviewed" && !includeDrafts) {
      warnings.push(`… ${relative(ROOT, file)} ignorado (status: ${u.status})`);
      continue;
    }
    const [from, to] = u.course.split("-");
    const lang = to;
    const course = (out.courses[u.course] ??= { id: u.course, from, to, unitIds: [], tracks: {} });
    const unitId = `${u.course}.${u.track ?? u.level}.u${String(u.unit).padStart(2, "0")}`;
    if (out.units[unitId]) fail(file, `unidade duplicada ${unitId}`);
    const known = new Set((out.commonErrors[u.course] ?? []).map((e) => e.key));

    const items: LearningItem[] = u.items.map((it) => ({
      id: `${u.course}.${it.kind}.${slug(it.term, lang)}`,
      ...it,
      level: u.level,
      unitId,
      audio: audioHash(it.term),
    }));
    for (const it of items) {
      // A track reuses a word the CEFR path already teaches (same id, same progress); it doesn't redefine it.
      if (out.items[it.id] && u.track) continue;
      // Redefining would move an item (and its users' progress) to another unit. The slug drops
      // accents, so this also catches "hätte" vs "hatte" sharing one id.
      if (out.items[it.id]) fail(file, `item ${it.id} já existe em ${out.items[it.id].unitId}`);
      out.items[it.id] = it;
    }

    const lessonIds: string[] = [];
    u.lessons.forEach((l, li) => {
      const lessonId = `${unitId}.l${String(li + 1).padStart(2, "0")}`;
      const exerciseIds: string[] = [];
      l.exercises.forEach((src, ei) => {
        const where = `lição ${li + 1} ("${l.title}") exercício ${ei + 1}`;
        if ("options" in src && src.options && "index" in src.solution && src.solution.index >= src.options.length)
          fail(file, `${where}: solution.index fora das opções`);
        if (src.type === "FILL_BLANK" && src.options && !src.options.includes(src.solution.accepted[0]))
          fail(file, `${where}: a resposta de FILL_BLANK precisa estar nas opções`);
        if (src.type === "WORD_BANK") {
          const tokens = new Set(src.solution.accepted[0].split(" "));
          for (const d of src.distractors) {
            if (/\s/.test(d)) fail(file, `${where}: distrator "${d}" tem mais de uma palavra`);
            if (tokens.has(d)) fail(file, `${where}: distrator "${d}" já faz parte da resposta`);
          }
        }
        if (src.type === "TRANSLATE_TYPE" && src.solution.accepted.length < 2 && src.difficulty >= 2)
          warnings.push(`… ${relative(ROOT, file)} ${where}: só 1 resposta aceita — considere variações`);
        for (const k of src.commonErrorKeys) if (!known.has(k)) fail(file, `${where}: commonErrorKey desconhecida "${k}"`);
        // Same label twice = ambiguous buttons and nothing to learn.
        if (src.type === "MATCH_PAIRS" && new Set(src.pairs.flat()).size !== src.pairs.length * 2)
          fail(file, `${where}: MATCH_PAIRS com rótulos repetidos`);
        if ("options" in src && src.options && new Set(src.options).size !== src.options.length) fail(file, `${where}: opções repetidas`);

        const id = `${lessonId}.e${String(ei + 1).padStart(2, "0")}`;
        const spoken = src.type === "LISTEN_TYPE" || src.type === "LISTEN_SELECT" ? src.prompt.audioText : targetTexts(src)[0];
        const ex: Exercise = { ...src, id, lessonId, level: u.level, itemIds: detectItems(src, items, lang), audio: audioHash(spoken) };
        out.exercises[id] = ex;
        exerciseIds.push(id);
      });
      out.lessons[lessonId] = { id: lessonId, unitId, title: l.title, index: li, exerciseIds };
      lessonIds.push(lessonId);
    });

    const used = new Set(lessonIds.flatMap((l) => out.lessons[l].exerciseIds.flatMap((e) => out.exercises[e].itemIds)));
    for (const it of items) if (!used.has(it.id)) warnings.push(`… ${relative(ROOT, file)}: item "${it.term}" não é praticado em nenhum exercício`);

    out.units[unitId] = {
      id: unitId,
      courseId: u.course,
      level: u.level,
      number: u.unit,
      title: u.title,
      goal: u.goal,
      grammar: u.grammar,
      story: u.story && { title: u.story.title, lines: u.story.lines.map((l) => ({ ...l, audio: audioHash(l.text) })) },
      lessonIds,
      itemIds: items.map((i) => i.id),
      ...(u.track && { track: u.track }),
    };
    if (u.track) (course.tracks[u.track] ??= []).push(unitId);
    else course.unitIds.push(unitId);
  }

  for (const c of Object.values(out.courses)) {
    c.unitIds.sort((a, b) => {
      const ua = out.units[a], ub = out.units[b];
      return CEFR.indexOf(ua.level) - CEFR.indexOf(ub.level) || ua.number - ub.number;
    });
    for (const ids of Object.values(c.tracks)) ids.sort((a, b) => out.units[a].number - out.units[b].number);
  }
  buildGlossary(CONTENT, out);
  for (const c of Object.keys(out.courses)) {
    const dir = join(ROOT, "public/audio", c);
    out.audio[c] = {};
    if (!existsSync(dir)) continue;
    for (const accent of readdirSync(dir)) {
      const m = join(dir, accent, "manifest.json");
      if (existsSync(m)) out.audio[c][accent] = JSON.parse(readFileSync(m, "utf8")) as string[];
    }
  }
  out.version = audioHash(JSON.stringify(out));
  return { out, errors, warnings };
}

const ARTICLES = new Set(["the", "a", "an", "der", "die", "das", "ein", "eine", "el", "la", "los", "las", "un", "una"]);
const glossFileSchema = z.object({ course: z.string(), toPt: z.record(z.string(), z.string()).default({}), fromPt: z.record(z.string(), z.string()).default({}) });

/** Word → translation per course: single-word items (and "der Hund"-style nouns) both ways, then content/glossary/<course>.yaml on top. */
function buildGlossary(CONTENT: string, out: CompiledContent) {
  for (const c of Object.keys(out.courses)) out.glossary[c] = { toPt: {}, fromPt: {} };
  for (const it of Object.values(out.items)) {
    const g = out.glossary[it.id.split(".")[0]];
    if (!g || it.kind === "rule") continue;
    const words = it.term.split(/\s+/).map(glossKey).filter(Boolean);
    const word = words.length === 1 ? words[0] : words.length === 2 && ARTICLES.has(words[0]) ? words[1] : undefined;
    if (word) g.toPt[word] ??= it.translation;
    for (const t of it.translation.replace(/\([^)]*\)/g, "").split(/\s*[/,]\s*/)) {
      const k = glossKey(t.replace(/^(?:o|a|os|as|um|uma)\s+/i, ""));
      if (k && !/\s/.test(k)) g.fromPt[k] ??= it.term;
    }
  }
  const dir = join(CONTENT, "glossary");
  for (const file of existsSync(dir) ? walk(dir) : []) {
    const data = load(file, glossFileSchema);
    if (!data) continue;
    const g = out.glossary[data.course];
    if (!g) {
      fail(file, `curso desconhecido ${data.course}`);
      continue;
    }
    for (const [k, v] of Object.entries(data.toPt)) g.toPt[glossKey(k)] = v;
    for (const [k, v] of Object.entries(data.fromPt)) g.fromPt[glossKey(k)] = v;
  }
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const { out, errors, warnings } = build();
  for (const w of warnings) console.warn(w);
  if (errors.length) {
    console.error(`\nConteúdo inválido (${errors.length} erro${errors.length > 1 ? "s" : ""}):`);
    for (const e of errors) console.error(e);
    process.exit(1);
  }
  mkdirSync(join(ROOT, "src/generated"), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out));
  const n = (o: object) => Object.keys(o).length;
  console.log(`✓ content.json — ${n(out.courses)} curso(s), ${n(out.units)} unidades, ${n(out.lessons)} lições, ${n(out.exercises)} exercícios, ${n(out.items)} itens`);
  if (!existsSync(join(ROOT, "public/audio"))) console.log("  (sem public/audio — rode `npm run audio:generate` no seu computador)");
}
