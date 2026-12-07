import { isCronAuthorized } from "@/server/cron-auth";
import { sendReminders } from "@/server/services/reminders";

/** Called hourly by .github/workflows/cron.yml. */
export async function POST(req: Request) {
  if (!isCronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await sendReminders());
}
