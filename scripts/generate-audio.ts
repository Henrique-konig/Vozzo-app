/**
 * Generates lesson audio LOCALLY with Piper TTS (open source, free) — run on your computer, not in CI.
 *
 * Requirements (once):
 *   pip install piper-tts            # Python package used by scripts/piper-batch.py
 *   ffmpeg on PATH                   # wav → mp3 48 kbps mono, 22 kHz, loudness-normalized
 *   Voices (.onnx + .onnx.json) into ./voices/ — from https://huggingface.co/rhasspy/piper-voices
 *   (en_US-lessac-high, en_GB-cori-high, de_DE-thorsten-high)
 *
 * Usage: npm run content:build && npm run audio:generate
 * Only missing files are generated (file name = hash of the text). Each folder records the voice in voice.txt;
 * switching voices regenerates that folder.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CompiledContent } from "../src/server/content/types";
import { audioHash, targetTexts } from "./content-lib";

const ROOT = join(import.meta.dirname, "..");
const VOICES: Record<string, Record<string, string>> = {
  "pt-en": {
    "en-US": "voices/en_US-lessac-high.onnx",
    "en-GB": "voices/en_GB-cori-high.onnx",
  },
  "pt-de": {
    "de-DE": "voices/de_DE-thorsten-high.onnx",
  },
  "pt-es": {
    "es-MX": "voices/es_MX-claude-high.onnx",
    "es-ES": "voices/es_ES-davefx-medium.onnx",
  },
};

const runs: Promise<void>[] = [];
const content = JSON.parse(readFileSync(join(ROOT, "src/generated/content.json"), "utf8")) as CompiledContent;

for (const course of Object.values(content.courses)) {
  const texts = new Map<string, string>();
  const add = (t: string) => texts.set(audioHash(t), t.trim());
  for (const it of Object.values(content.items)) {
    if (!it.id.startsWith(`${course.id}.`)) continue;
    add(it.term);
    if (it.example) add(it.example); // spoken on the Pronúncia screen
  }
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
    // Settings live in piper-batch.py; bump the "v" when they change so every file is redone.
    const stamp = `${model} v2`;
    const fresh = readFileSync(join(dir, "voice.txt"), { encoding: "utf8", flag: "a+" }).trim() !== stamp;
    const todo = Object.fromEntries([...texts].filter(([hash]) => fresh || !existsSync(join(dir, `${hash}.mp3`))));
    const jobs = join(tmpdir(), `vozzo-audio-${course.id}-${accent}.json`);
    writeFileSync(jobs, JSON.stringify(todo));
    // One process per voice, all voices at once.
    runs.push(
      new Promise((resolve, reject) => {
        const p = spawn("python3", ["-W", "ignore", join(ROOT, "scripts/piper-batch.py"), join(ROOT, model), jobs, dir], { stdio: "inherit" });
        p.on("error", reject);
        p.on("exit", (code) => {
          if (code !== 0) return reject(new Error(`piper ${accent} saiu com ${code}`));
          writeFileSync(join(dir, "voice.txt"), stamp + "\n");
          const manifest = [...texts.keys()].filter((h) => existsSync(join(dir, `${h}.mp3`)));
          writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
          console.log(`✓ ${course.id}/${accent}: ${Object.keys(todo).length} novos, ${manifest.length}/${texts.size} disponíveis`);
          resolve();
        });
      }),
    );
  }
}
Promise.all(runs).catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
