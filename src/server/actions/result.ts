import "server-only";
import { z } from "zod";
import { LessonError } from "../services/lesson";
import { RateLimitError } from "../services/rate-limit";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Turns expected errors into a typed result; unexpected ones are logged and hidden. */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof LessonError || e instanceof RateLimitError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: "Dados inválidos" };
    // Next.js redirect()/notFound() must propagate.
    if (e && typeof e === "object" && "digest" in e) throw e;
    console.error(e);
    return { ok: false, error: "Algo deu errado. Tente de novo." };
  }
}
