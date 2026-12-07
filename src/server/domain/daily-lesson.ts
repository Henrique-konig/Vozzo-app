export type DueCard = { itemId: string; retrievability: number; wrongCount: number; pinned: boolean };
export type DailyInput = {
  dueCards: DueCard[];
  /** itemId → candidate exercise ids (any lesson already seen). */
  exercisesByItem: Map<string, string[]>;
  /** Unseen exercises from the current lesson/unit, in curriculum order. */
  newExercises: string[];
  minutes: 5 | 10 | 15;
  /** Deterministic randomness for tests. */
  random?: () => number;
};

export const EXERCISES_PER_MINUTES = { 5: 8, 10: 14, 15: 20 } as const;
export const REVIEW_SHARE = 0.6;

/** Builds today's lesson: ~60% most-forgotten due items, ~40% new content; fills gaps from either side. */
export function buildDailyLesson({ dueCards, exercisesByItem, newExercises, minutes, random = Math.random }: DailyInput): string[] {
  const total = EXERCISES_PER_MINUTES[minutes];
  const priority = (c: DueCard) => c.retrievability - c.wrongCount * 0.1 - (c.pinned ? 0.2 : 0);
  const ordered = [...dueCards].sort((a, b) => priority(a) - priority(b));

  const review: string[] = [];
  const used = new Set<string>();
  for (const c of ordered) {
    const options = (exercisesByItem.get(c.itemId) ?? []).filter((e) => !used.has(e));
    if (!options.length) continue;
    const pick = options[Math.floor(random() * options.length)];
    used.add(pick);
    review.push(pick);
  }

  const wantReview = Math.round(total * REVIEW_SHARE);
  const fresh = newExercises.filter((e) => !used.has(e));
  const r = review.slice(0, Math.max(wantReview, total - fresh.length));
  const n = fresh.slice(0, total - r.length);
  // Interleave: new content in between reviews keeps it lively.
  const out: string[] = [];
  const step = n.length ? Math.max(1, Math.floor(r.length / n.length)) : Infinity;
  let ni = 0;
  r.forEach((e, i) => {
    out.push(e);
    if ((i + 1) % step === 0 && ni < n.length) out.push(n[ni++]);
  });
  return [...out, ...n.slice(ni)];
}
