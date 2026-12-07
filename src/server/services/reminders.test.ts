import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("../db", () => ({ db: {} }));
vi.mock("../env", () => ({ env: {} }));
const { reminderFor } = await import("./reminders");

describe("reminderFor", () => {
  const base = { reminderHour: 9, studiedToday: false, streak: 5, status: "at-risk" };
  it("no push when already studied", () => expect(reminderFor({ ...base, studiedToday: true }, 9)).toBeNull());
  it("chosen hour", () => expect(reminderFor(base, 9)?.title).toMatch(/Hora/));
  it("at-risk warning at 20h", () => expect(reminderFor(base, 20)?.title).toMatch(/risco/));
  it("nothing at other hours", () => expect(reminderFor(base, 13)).toBeNull());
  it("no at-risk warning without a streak", () => expect(reminderFor({ ...base, streak: 0, status: "out" }, 20)).toBeNull());
});
