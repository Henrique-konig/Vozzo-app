import Link from "next/link";
import type { Metadata } from "next";
import { getViewer } from "@/server/services/user";
import { SettingsForm } from "./settings-form";
import { AccountZone } from "./account-zone";
import { PushToggle } from "./push-toggle";
import { InstallCard } from "@/components/install-app";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const { user, accent, course } = await getViewer();
  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Configurações</h1>
      <Link href="/courses" className="flex items-center justify-between rounded-2xl border-2 border-border bg-surface p-4 font-semibold hover:bg-surface-2">
        <span>
          <span aria-hidden className="mr-2 text-2xl">{course.flag}</span>
          Estudando {course.name.toLowerCase()}
        </span>
        <span className="text-brand">Trocar idioma →</span>
      </Link>
      <SettingsForm
        accents={course.accents}
        initial={{
          name: user.name,
          username: user.username,
          bio: user.bio ?? "",
          timezone: user.timezone,
          isPublic: user.isPublic,
          dailyXpGoal: user.dailyXpGoal,
          goal: (user.goal as never) ?? null,
          accent,
          soundOn: user.soundOn,
          reminderHour: user.reminderHour,
        }}
      />
      <InstallCard />
      <PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />
      <AccountZone username={user.username} />
    </div>
  );
}
