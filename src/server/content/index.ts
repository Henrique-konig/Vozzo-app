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

/** All lessons of a course in curriculum order. */
export function courseLessons(courseId: string) {
  return (content.courses[courseId]?.unitIds ?? []).flatMap((u) => content.units[u].lessonIds.map((l) => content.lessons[l]));
}

export function exercisesOfLevel(courseId: string, level: string): Exercise[] {
  return Object.values(content.exercises).filter((e) => e.id.startsWith(`${courseId}.`) && e.level === level);
}

export function hasAudio(courseId: string, accent: string, hash: string): boolean {
  return content.audio[courseId]?.[accent]?.includes(hash) ?? false;
}

export { cefrOrder };
