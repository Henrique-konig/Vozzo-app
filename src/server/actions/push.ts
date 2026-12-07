"use server";
import { z } from "zod";
import { requireUserId } from "../auth";
import { db } from "../db";
import { run } from "./result";

const sub = z.object({ endpoint: z.url().max(1000), p256dh: z.string().max(200), auth: z.string().max(100) });

export async function savePushSubscriptionAction(input: z.input<typeof sub>) {
  return run(async () => {
    const userId = await requireUserId();
    const s = sub.parse(input);
    await db.pushSubscription.upsert({ where: { endpoint: s.endpoint }, create: { ...s, userId }, update: { ...s, userId } });
    return null;
  });
}

export async function removePushSubscriptionAction(endpoint: string) {
  return run(async () => {
    const userId = await requireUserId();
    await db.pushSubscription.deleteMany({ where: { userId, endpoint: z.string().max(1000).parse(endpoint) } });
    return null;
  });
}
