import { describe, expect, it } from "vitest";
import { Rating } from "ts-fsrs";
import { gradeFor, newCard, retrievability, review } from "./srs";

describe("srs", () => {
  const now = new Date("2026-12-07T12:00:00Z");

  it("maps results to grades", () => {
    expect(gradeFor("correct", true)).toBe(Rating.Good);
    expect(gradeFor("correct", false)).toBe(Rating.Hard);
    expect(gradeFor("almost", true)).toBe(Rating.Hard);
    expect(gradeFor("wrong", true)).toBe(Rating.Again);
  });

  it("good pushes due date further than again", () => {
    const c = newCard(now);
    const good = review(c, Rating.Good, now);
    const again = review(c, Rating.Again, now);
    expect(good.due.getTime()).toBeGreaterThan(again.due.getTime());
    expect(good.reps).toBe(1);
  });

  it("a wrong item comes back by tomorrow", () => {
    let c = review(newCard(now), Rating.Good, now);
    c = review(c, Rating.Good, c.due);
    const lapsed = review(c, Rating.Again, c.due);
    expect(lapsed.due.getTime() - c.due.getTime()).toBeLessThanOrEqual(24 * 3600 * 1000);
  });

  it("retrievability decays over time", () => {
    const c = review(newCard(now), Rating.Good, now);
    const soon = retrievability(c, new Date(now.getTime() + 3600e3));
    const later = retrievability(c, new Date(now.getTime() + 30 * 86400e3));
    expect(soon).toBeGreaterThan(later);
    expect(retrievability(newCard(now), now)).toBe(0);
  });
});
