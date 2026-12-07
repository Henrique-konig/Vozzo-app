import type { CefrLevel } from "../../content/schema";
import { CEFR } from "../../content/schema";

export type Rule =
  | { type: "streak"; days: number }
  | { type: "total_xp"; xp: number }
  | { type: "lessons_completed"; count: number }
  | { type: "perfect_lessons"; count: number }
  | { type: "level_reached"; level: CefrLevel }
  | { type: "words_mastered"; count: number }
  | { type: "exam_score"; minScore: number }
  | { type: "time_of_day"; before?: number; after?: number } // local hour; "Coruja", "Madrugador"
  | { type: "followers"; count: number }
  | { type: "following"; count: number }
  | { type: "comeback"; daysAway: number }
  | { type: "courses"; count: number }
  | { type: "reviews_done"; count: number }
  | { type: "journal_entries"; count: number }
  | { type: "exams_taken"; count: number };

export type Tier = "bronze" | "silver" | "gold" | "legendary";
export type AchievementDef = { id: string; title: string; description: string; icon: string; tier: Tier; secret?: boolean; rule: Rule };

export type AchievementEvent = "lesson_completed" | "exam_finished" | "follow_created" | "review_done" | "journal_written";

/** Snapshot of the user's stats used to evaluate every rule. */
export type Stats = {
  streak: number;
  totalXp: number;
  lessonsCompleted: number;
  perfectLessons: number;
  highestLevel: CefrLevel;
  wordsMastered: number;
  bestExamScore: number; // 0–1
  examsTaken: number;
  localHour: number | null; // hour of the triggering activity
  followers: number;
  following: number;
  daysAway: number; // gap before today's activity
  courses: number;
  reviewsDone: number;
  journalEntries: number;
};

/** Progress toward a rule as [value, target]. */
export function progressOf(rule: Rule, s: Stats): [number, number] {
  switch (rule.type) {
    case "streak": return [s.streak, rule.days];
    case "total_xp": return [s.totalXp, rule.xp];
    case "lessons_completed": return [s.lessonsCompleted, rule.count];
    case "perfect_lessons": return [s.perfectLessons, rule.count];
    case "level_reached": return [CEFR.indexOf(s.highestLevel), CEFR.indexOf(rule.level)];
    case "words_mastered": return [s.wordsMastered, rule.count];
    case "exam_score": return [Math.round(s.bestExamScore * 100), Math.round(rule.minScore * 100)];
    case "exams_taken": return [s.examsTaken, rule.count];
    case "followers": return [s.followers, rule.count];
    case "following": return [s.following, rule.count];
    case "courses": return [s.courses, rule.count];
    case "reviews_done": return [s.reviewsDone, rule.count];
    case "journal_entries": return [s.journalEntries, rule.count];
    case "comeback": return [s.daysAway >= rule.daysAway ? 1 : 0, 1];
    case "time_of_day": {
      const h = s.localHour;
      const ok = h !== null && (rule.after === undefined || h >= rule.after) && (rule.before === undefined || h < rule.before);
      return [ok ? 1 : 0, 1];
    }
  }
}

export type Evaluation = { id: string; progress: number; unlocked: boolean };

/** Evaluate all definitions; caller persists and only announces newly unlocked ones. */
export function evaluate(defs: AchievementDef[], stats: Stats, alreadyUnlocked: Set<string>): Evaluation[] {
  return defs
    .filter((d) => !alreadyUnlocked.has(d.id))
    .map((d) => {
      const [value, target] = progressOf(d.rule, stats);
      return { id: d.id, progress: Math.max(0, Math.min(value, target)), unlocked: value >= target };
    });
}
