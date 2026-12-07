import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { db } from "../db";
import { env } from "../env";
import { localDate, localHour } from "../domain/dates";
import { streakStatus } from "../domain/streak";

export const AT_RISK_HOUR = 20;

/** Pure decision: should this user get a push right now? */
export function reminderFor(u: { reminderHour: number | null; studiedToday: boolean; streak: number; status: string }, hour: number) {
  if (u.studiedToday) return null;
  if (hour === AT_RISK_HOUR && u.streak > 0 && u.status === "at-risk")
    return { title: `🔥 Sua sequência de ${u.streak} dias está em risco`, body: "Uma lição de 5 minutos mantém o fogo aceso.", url: "/daily?min=5" };
  if (u.reminderHour === hour) return { title: "Hora de estudar!", body: "Sua lição diária está pronta.", url: "/daily" };
  return null;
}

export async function sendReminders(now = new Date()) {
  if (!env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return { sent: 0, skipped: "vapid not configured" };
  setVapidDetails(env.VAPID_SUBJECT, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  const users = await db.user.findMany({
    where: { pushSubs: { some: {} } },
    select: { id: true, timezone: true, reminderHour: true, streak: true, pushSubs: true },
  });
  let sent = 0;
  for (const u of users) {
    const today = localDate(now, u.timezone);
    const hour = localHour(now, u.timezone);
    if (hour !== AT_RISK_HOUR && hour !== u.reminderHour) continue;
    const day = await db.dailyActivity.findUnique({ where: { userId_localDate: { userId: u.id, localDate: today } }, select: { lessons: true } });
    const st = streakStatus(u.streak ?? { current: 0, longest: 0, lastActiveDate: null, freezes: 0 }, today);
    const msg = reminderFor({ reminderHour: u.reminderHour, studiedToday: (day?.lessons ?? 0) > 0, streak: st.current, status: st.status }, hour);
    if (!msg) continue;
    for (const s of u.pushSubs) {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => null);
      }
    }
  }
  return { sent };
}
