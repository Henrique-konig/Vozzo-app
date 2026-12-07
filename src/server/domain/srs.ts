import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from "ts-fsrs";
import type { AnswerResult } from "./answer-check";

const scheduler = fsrs(generatorParameters({ enable_fuzz: true }));

export type CardFields = {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: "NEW" | "LEARNING" | "REVIEW" | "RELEARNING";
  lastReview: Date | null;
};

const STATE_NAMES = ["NEW", "LEARNING", "REVIEW", "RELEARNING"] as const;

export function gradeFor(result: AnswerResult, firstTry: boolean): Grade {
  if (result === "wrong") return Rating.Again;
  if (result === "almost" || !firstTry) return Rating.Hard;
  return Rating.Good;
}

function toCard(f: CardFields): Card {
  return {
    due: f.due,
    stability: f.stability,
    difficulty: f.difficulty,
    elapsed_days: f.elapsedDays,
    scheduled_days: f.scheduledDays,
    learning_steps: f.learningSteps,
    reps: f.reps,
    lapses: f.lapses,
    state: State[f.state === "NEW" ? "New" : f.state === "LEARNING" ? "Learning" : f.state === "REVIEW" ? "Review" : "Relearning"],
    last_review: f.lastReview ?? undefined,
  };
}

function fromCard(c: Card): CardFields {
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: STATE_NAMES[c.state],
    lastReview: c.last_review ?? null,
  };
}

export function newCard(now: Date): CardFields {
  return fromCard(createEmptyCard(now));
}

export function review(card: CardFields, grade: Grade, now: Date): CardFields {
  return fromCard(scheduler.next(toCard(card), now, grade).card);
}

/** Probability (0–1) the user still remembers the item at `at` (D1 memory strength). */
export function retrievability(card: CardFields, at: Date): number {
  if (card.state === "NEW" || !card.lastReview) return 0;
  return scheduler.get_retrievability(toCard(card), at, false);
}

/** Item counts as "mastered" when stable for ≥ 21 days. */
export const MASTERED_STABILITY = 21;
export const isMastered = (c: Pick<CardFields, "state" | "stability">) => c.state === "REVIEW" && c.stability >= MASTERED_STABILITY;
