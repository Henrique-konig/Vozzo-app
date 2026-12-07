/**
 * Generates lesson audio LOCALLY with Piper TTS (open source, free) — run on your computer, not in CI.
 *
 * Requirements (once):
 *   pip install piper-tts            # gives the `piper` command
 *   ffmpeg on PATH                   # wav → mp3 32 kbps mono
 *   Voices (.onnx + .onnx.json) into ./voices/ — from https://huggingface.co/rhasspy/piper-voices
 *   or https://github.com/rhasspy/piper/releases/tag/v0.0.2 (en-us-lessac-medium, en-gb-southern_english_female-low, de-thorsten-low)
 *
 * Usage: npm run content:build && npm run audio:generate
 * Only missing files are generated (file name = hash of the text).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CompiledContent } from "../src/server/content/types";
import { audioHash, targetTexts } from "./content-lib";

const ROOT = join(import.meta.dirname, "..");
const VOICES: Record<string, Record<string, string>> = {
  "pt-en": {
    "en-US": "voices/en_US-lessac-medium.onnx",
    "en-GB": "voices/en_GB-southern_english_female-low.onnx",
  },
  "pt-de": {
    "de-DE": "voices/de_DE-thorsten-low.onnx",
  },
};

const content = JSON.parse(readFileSync(join(ROOT, "src/generated/content.json"), "utf8")) as CompiledContent;

for (const course of Object.values(content.courses)) {
  const texts = new Map<string, string>();
  const add = (t: string) => texts.set(audioHash(t), t.trim());
  for (const it of Object.values(content.items)) if (it.id.startsWith(`${course.id}.`)) add(it.term);
  for (const ex of Object.values(content.exercises)) {
    if (!ex.id.startsWith(`${course.id}.`)) continue;
    if (ex.type === "LISTEN_TYPE" || ex.type === "LISTEN_SELECT") add(ex.prompt.audioText);
    else add(targetTexts(ex)[0]);
  }
  for (const u of course.unitIds.map((id) => content.units[id])) u.story?.lines.forEach((l) => add(l.text));

  for (const [accent, model] of Object.entries(VOICES[course.id] ?? {})) {
    if (!existsSync(join(ROOT, model))) {
      console.warn(`! voz ausente para ${accent}: ${model} — pulando`);
      continue;
    }
    const dir = join(ROOT, "public/audio", course.id, accent);
    mkdirSync(dir, { recursive: true });
    let made = 0;
    for (const [hash, text] of texts) {
      const mp3 = join(dir, `${hash}.mp3`);
      if (existsSync(mp3)) continue;
      const wav = join(dir, `${hash}.wav`);
      execFileSync("piper", ["--model", join(ROOT, model), "--output_file", wav], { input: text });
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-b:a", "32k", mp3]);
      rmSync(wav);
      made++;
    }
    const manifest = [...texts.keys()].filter((h) => existsSync(join(dir, `${h}.mp3`)));
    writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
    console.log(`✓ ${course.id}/${accent}: ${made} novos, ${manifest.length}/${texts.size} disponíveis`);
  }
}
