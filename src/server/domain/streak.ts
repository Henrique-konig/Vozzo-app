import { addDays, daysBetween } from "./dates";

export const MAX_FREEZES = 2;
export const FREEZE_EVERY = 7;
export const MILESTONES = [7, 30, 100, 365] as const;

export type StreakState = {
  current: number;
  longest: number;
  lastActiveDate: string | null;
  freezes: number;
};

export type StreakUpdate = {
  state: StreakState;
  /** Local dates covered by a freeze (mark DailyActivity.freezeUsed). */
  frozenDates: string[];
  /** True when this is the first activity of `today`. */
  firstToday: boolean;
  freezeEarned: boolean;
  milestone: number | null;
  reset: boolean;
};

/** Apply a qualifying activity (≥1 lesson completed) on local date `today`. */
export function recordActivity(prev: StreakState, today: string): StreakUpdate {
  const base = { frozenDates: [] as string[], freezeEarned: false, milestone: null, reset: false };
  if (prev.lastActiveDate === null) {
    return withEarnings({ ...base, state: { ...prev, current: 1, lastActiveDate: today }, firstToday: true }, prev);
  }

  const gap = daysBetween(prev.lastActiveDate, today);
  // Same day — or "earlier" after a timezone change: never create or erase days.
  if (gap <= 0) return { ...base, state: prev, firstToday: false };

  const missed = gap - 1;
  if (missed === 0) {
    return withEarnings({ ...base, state: { ...prev, current: prev.current + 1, lastActiveDate: today }, firstToday: true }, prev);
  }
  if (missed <= prev.freezes) {
    const frozenDates = Array.from({ length: missed }, (_, i) => addDays(prev.lastActiveDate!, i + 1));
    return withEarnings(
      {
        ...base,
        frozenDates,
        state: { ...prev, current: prev.current + 1, freezes: prev.freezes - missed, lastActiveDate: today },
        firstToday: true,
      },
      prev,
    );
  }
  return withEarnings({ ...base, reset: true, state: { ...prev, current: 1, lastActiveDate: today }, firstToday: true }, prev);
}

function withEarnings(u: StreakUpdate, prev: StreakState): StreakUpdate {
  const s = u.state;
  s.longest = Math.max(prev.longest, s.current);
  if (s.current !== prev.current && s.current % FREEZE_EVERY === 0 && s.freezes < MAX_FREEZES) {
    s.freezes += 1;
    u.freezeEarned = true;
  }
  u.milestone = s.current !== prev.current && (MILESTONES as readonly number[]).includes(s.current) ? s.current : null;
  return u;
}

export type FlameStatus = "lit" | "at-risk" | "out";

/** What the UI shows right now, without writing anything. */
export function streakStatus(s: StreakState, today: string): { status: FlameStatus; current: number } {
  if (!s.lastActiveDate || s.current === 0) return { status: "out", current: 0 };
  const gap = daysBetween(s.lastActiveDate, today);
  if (gap <= 0) return { status: "lit", current: s.current };
  if (gap - 1 <= s.freezes) return { status: "at-risk", current: s.current };
  return { status: "out", current: 0 };
}
