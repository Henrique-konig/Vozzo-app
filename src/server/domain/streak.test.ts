import { describe, expect, it } from "vitest";
import { localDate } from "./dates";
import { recordActivity, streakStatus, type StreakState } from "./streak";

const s = (p: Partial<StreakState> = {}): StreakState => ({ current: 0, longest: 0, lastActiveDate: null, freezes: 0, ...p });

describe("recordActivity", () => {
  it("first ever activity starts at 1", () => {
    const u = recordActivity(s(), "2026-12-07");
    expect(u.state).toMatchObject({ current: 1, longest: 1, lastActiveDate: "2026-12-07" });
    expect(u.firstToday).toBe(true);
  });

  it("two lessons same day count once", () => {
    const a = recordActivity(s(), "2026-12-07").state;
    const b = recordActivity(a, "2026-12-07");
    expect(b.state.current).toBe(1);
    expect(b.firstToday).toBe(false);
  });

  it("consecutive day increments", () => {
    const u = recordActivity(s({ current: 3, longest: 3, lastActiveDate: "2026-12-06" }), "2026-12-07");
    expect(u.state.current).toBe(4);
  });

  it("missed day without freeze resets to 1, keeps longest", () => {
    const u = recordActivity(s({ current: 10, longest: 12, lastActiveDate: "2026-12-04" }), "2026-12-07");
    expect(u.state).toMatchObject({ current: 1, longest: 12 });
    expect(u.reset).toBe(true);
  });

  it("2 missed days with 1 freeze resets (not enough freezes)", () => {
    const u = recordActivity(s({ current: 5, longest: 5, lastActiveDate: "2026-12-04", freezes: 1 }), "2026-12-07");
    expect(u.state.current).toBe(1);
    expect(u.state.freezes).toBe(1);
    expect(u.frozenDates).toEqual([]);
  });

  it("1 missed day with 1 freeze consumes it and continues", () => {
    const u = recordActivity(s({ current: 5, longest: 5, lastActiveDate: "2026-12-05", freezes: 1 }), "2026-12-07");
    expect(u.state).toMatchObject({ current: 6, freezes: 0 });
    expect(u.frozenDates).toEqual(["2026-12-06"]);
  });

  it("2 missed days with 2 freezes consumes both", () => {
    const u = recordActivity(s({ current: 5, lastActiveDate: "2026-12-04", freezes: 2 }), "2026-12-07");
    expect(u.state).toMatchObject({ current: 6, freezes: 0 });
    expect(u.frozenDates).toEqual(["2026-12-05", "2026-12-06"]);
  });

  it("earns a freeze every 7 days, capped at 2", () => {
    expect(recordActivity(s({ current: 6, lastActiveDate: "2026-12-06" }), "2026-12-07").state.freezes).toBe(1);
    expect(recordActivity(s({ current: 13, lastActiveDate: "2026-12-06", freezes: 2 }), "2026-12-07").state.freezes).toBe(2);
  });

  it("reports milestones", () => {
    expect(recordActivity(s({ current: 29, lastActiveDate: "2026-12-06" }), "2026-12-07").milestone).toBe(30);
    expect(recordActivity(s({ current: 30, lastActiveDate: "2026-12-06" }), "2026-12-07").milestone).toBeNull();
  });

  it("timezone change that moves 'today' backwards never creates or erases days", () => {
    const prev = s({ current: 4, longest: 4, lastActiveDate: "2026-12-07" });
    const u = recordActivity(prev, "2026-12-06");
    expect(u.state).toEqual(prev);
  });

  it("month and year boundaries", () => {
    expect(recordActivity(s({ current: 1, lastActiveDate: "2026-12-31" }), "2027-01-01").state.current).toBe(2);
    expect(recordActivity(s({ current: 1, lastActiveDate: "2028-02-28" }), "2028-02-29").state.current).toBe(2);
  });
});

describe("local dates (midnight, DST, timezone change)", () => {
  it("midnight turnover uses the user's timezone, not UTC", () => {
    // 02:30 UTC on Dec 8 is still Dec 7 in São Paulo (UTC−3)
    const at = new Date("2026-12-08T02:30:00Z");
    expect(localDate(at, "America/Sao_Paulo")).toBe("2026-12-07");
    expect(localDate(at, "Europe/Lisbon")).toBe("2026-12-08");
  });

  it("DST change day (New York, 2026-03-08) still yields consecutive days", () => {
    const before = localDate(new Date("2026-03-08T04:30:00Z"), "America/New_York"); // 23:30 Mar 7 EST
    const after = localDate(new Date("2026-03-09T03:30:00Z"), "America/New_York"); // 23:30 Mar 8 EDT
    expect([before, after]).toEqual(["2026-03-07", "2026-03-08"]);
    const u = recordActivity(s({ current: 2, lastActiveDate: before }), after);
    expect(u.state.current).toBe(3);
  });

  it("user travels east and does lessons on consecutive local days", () => {
    const d1 = localDate(new Date("2026-12-07T20:00:00Z"), "America/Sao_Paulo"); // 17:00 Dec 7
    const d2 = localDate(new Date("2026-12-08T01:00:00Z"), "Asia/Tokyo"); // 10:00 Dec 8
    const u = recordActivity(s({ current: 1, lastActiveDate: d1 }), d2);
    expect(u.state.current).toBe(2);
  });
});

describe("streakStatus", () => {
  it("lit today, at-risk yesterday, out after a gap", () => {
    const st = s({ current: 3, lastActiveDate: "2026-12-07" });
    expect(streakStatus(st, "2026-12-07")).toEqual({ status: "lit", current: 3 });
    expect(streakStatus(st, "2026-12-08")).toEqual({ status: "at-risk", current: 3 });
    expect(streakStatus(st, "2026-12-09")).toEqual({ status: "out", current: 0 });
    expect(streakStatus({ ...st, freezes: 1 }, "2026-12-09")).toEqual({ status: "at-risk", current: 3 });
  });
});
