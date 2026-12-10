"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession, requireUserId } from "../auth";
import { adminEmails } from "../env";
import { enforce } from "../services/rate-limit";
import { reportExercise, resolveExerciseReports } from "../services/reports";
import { run } from "./result";

const answerSchema = z.object({
  text: z.string().max(500).optional(),
  tokens: z.array(z.string().max(60)).max(40).optional(),
  index: z.number().int().min(0).max(10).optional(),
  pairs: z.array(z.tuple([z.string().max(100), z.string().max(100)])).max(10).optional(),
});

export async function reportExerciseAction(input: { exerciseId: string; kind: string; note?: string; answer?: unknown }) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`report:${userId}`, 30, 3600);
    const i = z
      .object({ exerciseId: z.string().max(80), kind: z.enum(["audio", "answer", "other"]), note: z.string().trim().max(500).optional(), answer: answerSchema.nullish() })
      .parse(input);
    await reportExercise(userId, { ...i, answer: i.answer ?? undefined });
  });
}

export async function resolveReportAction(exerciseId: string) {
  return run(async () => {
    const s = await getSession();
    if (!s || !adminEmails.includes(s.user.email.toLowerCase())) throw new Error("forbidden");
    await resolveExerciseReports(z.string().max(80).parse(exerciseId));
    revalidatePath("/admin/reports");
  });
}
