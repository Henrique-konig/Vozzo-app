import "server-only";
import raw from "@/generated/content.json";
import type { CompiledContent, Exercise } from "./types";
import { cefrOrder } from "./levels";

export const content = raw as unknown as CompiledContent;
export { DEFAULT_COURSE } from "@/lib/courses";

export const getCourse = (id: string) => content.courses[id];
export const getLesson = (id: string) => content.lessons[id];
export const getExercise = (id: string) => content.exercises[id];
export const getUnit = (id: string) => content.units[id];
export const commonErrorsFor = (courseId: string) => content.commonErrors[courseId] ?? [];

/** All lessons of a course in curriculum order, or of one of its professional tracks. */
export function courseLessons(courseId: string, track?: string) {
  const c = content.courses[courseId];
  const units = (track ? c?.tracks[track] : c?.unitIds) ?? [];
  return units.flatMap((u) => content.units[u].lessonIds.map((l) => content.lessons[l]));
}

/** Track of the unit a lesson belongs to (undefined = CEFR path). */
export const trackOf = (lessonId: string) => content.units[content.lessons[lessonId]?.unitId]?.track;

/** Exercises of the CEFR path at a level (placement and exams leave professional tracks out). */
export function exercisesOfLevel(courseId: string, level: string): Exercise[] {
  return Object.values(content.exercises).filter((e) => e.id.startsWith(`${courseId}.`) && e.level === level && !trackOf(e.lessonId));
}

export function hasAudio(courseId: string, accent: string, hash: string): boolean {
  return content.audio[courseId]?.[accent]?.includes(hash) ?? false;
}

export { cefrOrder };
