import { addDays, daysBetween } from "./dates";

/** D1 = came back the next day; D7 = any active day in days 7–13; D30 = any active day in days 30–36 (counted from the signup day). */
export const RETENTION_WINDOWS = [
  { key: "d1", label: "D1", from: 1, to: 1 },
  { key: "d7", label: "D7", from: 7, to: 13 },
  { key: "d30", label: "D30", from: 30, to: 36 },
] as const;

export type Cohort = { signup: string; active: string[] };
export type RetentionRow = { key: string; label: string; eligible: number; retained: number; pct: number | null };

/**
 * Share of users who came back, among those whose window has fully passed by `today`
 * (a user who signed up yesterday has no D7 yet: counting them would drag the number down).
 * Dates are "YYYY-MM-DD" in each user's timezone.
 */
export function retention(cohorts: Cohort[], today: string): RetentionRow[] {
  return RETENTION_WINDOWS.map((w) => {
    let eligible = 0;
    let retained = 0;
    for (const c of cohorts) {
      if (daysBetween(c.signup, today) <= w.to) continue;
      eligible++;
      const start = addDays(c.signup, w.from);
      const end = addDays(c.signup, w.to);
      if (c.active.some((d) => d >= start && d <= end)) retained++;
    }
    return { key: w.key, label: w.label, eligible, retained, pct: eligible ? Math.round((retained / eligible) * 100) : null };
  });
}
