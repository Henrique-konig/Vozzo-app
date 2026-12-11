import "server-only";
import { db } from "../db";
import { addDays, isValidTimeZone, localDate } from "../domain/dates";
import { retention } from "../domain/retention";

/** Neon Free: 1 GB of Postgres storage per project. */
export const DB_LIMIT_MB = 1024;

/** Numbers for /admin/usage (UTC days). */
export async function usageStats(now = new Date()) {
  const today = localDate(now, "UTC");
  const weekAgo = addDays(today, -6);
  const since = new Date(`${addDays(today, -13)}T00:00:00Z`);
  const [users, newUsers7, active7, active30, answers, journal, speak, imports, reports, size, tables, perDay] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: new Date(`${weekAgo}T00:00:00Z`) } } }),
    db.dailyActivity.groupBy({ by: ["userId"], where: { localDate: { gte: weekAgo } } }).then((r) => r.length),
    db.dailyActivity.groupBy({ by: ["userId"], where: { localDate: { gte: addDays(today, -29) } } }).then((r) => r.length),
    db.exerciseAnswer.count(),
    db.journalEntry.count({ where: { localDate: { gte: weekAgo } } }),
    db.pronunciationAttempt.count({ where: { createdAt: { gte: new Date(`${weekAgo}T00:00:00Z`) } } }),
    db.importedSource.count(),
    db.report.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.$queryRaw<{ bytes: bigint }[]>`SELECT pg_database_size(current_database()) AS bytes`,
    db.$queryRaw<{ name: string; bytes: bigint }[]>`
      SELECT relname AS name, pg_total_relation_size(relid) AS bytes
      FROM pg_catalog.pg_statio_user_tables ORDER BY bytes DESC LIMIT 6`,
    db.$queryRaw<{ day: string; n: bigint }[]>`
      SELECT to_char("completedAt", 'YYYY-MM-DD') AS day, count(*) AS n
      FROM "LessonAttempt" WHERE "completedAt" >= ${since} GROUP BY 1`,
  ]);
  const counts = new Map(perDay.map((r) => [r.day, Number(r.n)]));
  return {
    users,
    newUsers7,
    active7,
    active30,
    answers,
    journal,
    speak,
    imports,
    reports,
    dbMb: Number(size[0]?.bytes ?? 0) / 1024 / 1024,
    tables: tables.map((t) => ({ name: t.name, mb: Number(t.bytes) / 1024 / 1024 })),
    lessons: Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, i - 13);
      return { day, n: counts.get(day) ?? 0 };
    }),
  };
}

/** Signups in the last RETENTION_DAYS: recent enough to reflect the app as it is now, old enough to have a D30. */
export const RETENTION_DAYS = 120;

/** D1/D7/D30 for recent signups, from DailyActivity (any XP that day counts as active). */
export async function retentionStats(now = new Date()) {
  const recent = { createdAt: { gte: new Date(now.getTime() - RETENTION_DAYS * 86_400_000) } };
  const [users, activity] = await Promise.all([
    db.user.findMany({ where: recent, select: { id: true, createdAt: true, timezone: true } }),
    db.dailyActivity.findMany({ where: { user: recent }, select: { userId: true, localDate: true } }),
  ]);
  const byUser = new Map<string, string[]>();
  for (const a of activity) byUser.set(a.userId, [...(byUser.get(a.userId) ?? []), a.localDate]);
  const cohorts = users.map((u) => ({
    signup: localDate(u.createdAt, isValidTimeZone(u.timezone) ? u.timezone : "America/Sao_Paulo"),
    active: byUser.get(u.id) ?? [],
  }));
  return retention(cohorts, localDate(now, "UTC"));
}
