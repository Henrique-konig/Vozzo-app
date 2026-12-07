"use server";
import { z } from "zod";
import { requireUserId } from "../auth";
import { answerExam, finishExam, placementStep, startWeeklyExam } from "../services/exam";
import { enforce } from "../services/rate-limit";
import { activeCourse, ensureEnrollment } from "../services/user";
import { run } from "./result";

const answer = z.object({
  text: z.string().max(500).optional(),
  tokens: z.array(z.string().max(60)).max(40).optional(),
  index: z.number().int().min(0).max(10).optional(),
  pairs: z.array(z.tuple([z.string().max(100), z.string().max(100)])).max(10).optional(),
});

export async function startExamAction() {
  return run(async () => {
    const userId = await requireUserId();
    const { courseId } = await activeCourse(userId);
    await ensureEnrollment(userId, courseId);
    return startWeeklyExam(userId, courseId);
  });
}

export async function answerExamAction(input: { examId: string; exerciseId: string; answer: unknown }) {
  return run(async () => {
    const userId = await requireUserId();
    await enforce(`exam:${userId}`, 60, 60);
    const a = z.object({ examId: z.string().max(40), exerciseId: z.string().max(80), answer }).parse(input);
    return answerExam(userId, a.examId, a.exerciseId, a.answer);
  });
}

export async function finishExamAction(examId: string) {
  return run(async () => {
    const e = await finishExam(await requireUserId(), z.string().max(40).parse(examId));
    return { id: e.id };
  });
}

export async function placementAction(last?: { exerciseId: string; answer: unknown }) {
  return run(async () => {
    const userId = await requireUserId();
    const { courseId } = await activeCourse(userId);
    await ensureEnrollment(userId, courseId);
    await enforce(`placement:${userId}`, 60, 60);
    const parsed = last ? z.object({ exerciseId: z.string().max(80), answer }).parse(last) : undefined;
    return placementStep(userId, courseId, parsed);
  });
}
