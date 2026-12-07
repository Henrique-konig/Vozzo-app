import type { Metadata } from "next";
import { getViewer } from "@/server/services/user";
import { SettingsForm } from "./settings-form";
import { AccountZone } from "./account-zone";
import { PushToggle } from "./push-toggle";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const { user } = await getViewer();
  return (
    <div className="mx-auto grid max-w-xl gap-8">
      <h1 className="text-3xl font-bold">Configurações</h1>
      <SettingsForm
        initial={{
          name: user.name,
          username: user.username,
          bio: user.bio ?? "",
          timezone: user.timezone,
          isPublic: user.isPublic,
          dailyXpGoal: user.dailyXpGoal,
          goal: (user.goal as never) ?? null,
          accent: user.accent as "en-US",
          soundOn: user.soundOn,
          reminderHour: user.reminderHour,
        }}
      />
      <PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />
      <AccountZone username={user.username} />
    </div>
  );
}
