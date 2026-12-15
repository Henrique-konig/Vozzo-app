"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "../auth";
import { db } from "../db";
import { activeCourse } from "../services/user";
import { ALL_ACCENTS } from "@/lib/courses";
import { enforce } from "../services/rate-limit";
import { importText, pronunciationStats, savePronunciation, speakingSentences, writeJournal } from "../services/practice";
import { getViewer } from "../services/user";
import { run } from "./result";

const ltMatches = z
  .array(
    z.object({
      offset: z.number().int().min(0),
      length: z.number().int().min(0).max(1500),
      message: z.string().max(500),
      replacements: z.array(z.object({ value: z.string().max(200) })).max(5),
    }),
  )
  .max(200)
  .nullable();

export async function writeJournalAction(text: string, matches: unknown = null) {
  return run(async () => {
    const userId = await requireUserId();
    const t = z.string().trim().min(10, "Escreva pelo menos uma frase").max(1500).parse(text);
    await enforce(`journal:${userId}`, 10, 86400);
    const r = await writeJournal(userId, (await activeCourse(userId)).courseId, t, ltMatches.parse(matches));
    revalidatePath("/journal");
    return r;
  });
}

export async function pronunciationAction(input: { text: string; heard: string[]; accent: string; itemId?: string }) {
  return run(async () => {
    const userId = await requireUserId();
    const i = z
      .object({ text: z.string().trim().min(1).max(300), heard: z.array(z.string().max(600)).max(5), accent: z.string().refine((a) => ALL_ACCENTS.includes(a)), itemId: z.string().max(80).optional() })
      .parse(input);
    await enforce(`speak:${userId}`, 120, 3600);
    return savePronunciation(userId, i);
  });
}

export async function importTextAction(input: { title: string; text: string }) {
  const r = await run(async () => {
    const userId = await requireUserId();
    const i = z.object({ title: z.string().trim().min(1).max(80), text: z.string().trim().min(20, "Cole um texto maior").max(10000) }).parse(input);
    await enforce(`import:${userId}`, 10, 3600);
    return importText(userId, (await activeCourse(userId)).courseId, i);
  });
  if (r.ok) redirect(`/import/${r.data.id}`);
  return r;
}

export async function deleteImportAction(id: string) {
  return run(async () => {
    const userId = await requireUserId();
    await db.importedSource.deleteMany({ where: { id: z.string().max(40).parse(id), userId } });
    revalidatePath("/import");
    return null;
  });
}

/** Next batch of pronunciation sentences; `seen` = keys already shown in this session. */
export async function moreSentencesAction(seen: string[]) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`speak-more:${userId}`, 60, 60);
    const keys = z.array(z.string().max(16)).max(2000).parse(seen);
    const v = await getViewer();
    const stats = await pronunciationStats(userId, v.course.lang);
    return speakingSentences(userId, v.courseId, v.accent, { seen: keys, hardWords: stats.hardWords.map((w) => w.word) });
  });
}
