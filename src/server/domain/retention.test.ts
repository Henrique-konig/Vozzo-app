import { describe, expect, it } from "vitest";
import { retention } from "./retention";

const by = (rows: ReturnType<typeof retention>, k: string) => rows.find((r) => r.key === k)!;

describe("retention", () => {
  it("counts a user only once their window has fully passed", () => {
    const rows = retention([{ signup: "2026-12-10", active: ["2026-12-10", "2026-12-11"] }], "2026-12-11");
    expect(by(rows, "d1").eligible).toBe(0);
    const later = retention([{ signup: "2026-12-10", active: ["2026-12-10", "2026-12-11"] }], "2026-12-12");
    expect(by(later, "d1")).toMatchObject({ eligible: 1, retained: 1, pct: 100 });
    expect(by(later, "d7")).toMatchObject({ eligible: 0, pct: null });
  });

  it("D1 is the next day only; D7 is any day 7–13; D30 any day 30–36", () => {
    const cohorts = [
      { signup: "2026-10-01", active: ["2026-10-01", "2026-10-03", "2026-10-14", "2026-11-06"] }, // D1 no; day 13 → D7; day 36 → D30
      { signup: "2026-10-01", active: ["2026-10-02", "2026-10-07", "2026-11-07"] }, // D1 yes; day 6 and 37 → neither
    ];
    const rows = retention(cohorts, "2026-12-11");
    expect(by(rows, "d1")).toMatchObject({ eligible: 2, retained: 1, pct: 50 });
    expect(by(rows, "d7")).toMatchObject({ eligible: 2, retained: 1, pct: 50 });
    expect(by(rows, "d30")).toMatchObject({ eligible: 2, retained: 1, pct: 50 });
  });

  it("does not count the signup day itself", () => {
    const rows = retention([{ signup: "2026-12-01", active: ["2026-12-01"] }], "2026-12-11");
    expect(by(rows, "d1")).toMatchObject({ eligible: 1, retained: 0, pct: 0 });
  });
});
