import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { InstallCard } from "@/components/install-app";
import { getViewer } from "@/server/services/user";
import { AccountZone } from "./account-zone";
import { PushToggle } from "./push-toggle";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const { user, accent, course } = await getViewer();
  return (
    <div className="mx-auto grid max-w-2xl gap-8 md:gap-10">
      <header className="grid gap-5">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Configurações</h1>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href={`/profile/${user.username}`} className="lift group flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card hover:bg-surface-2">
            <Avatar name={user.name} src={user.image} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{user.name}</span>
              <span className="block truncate text-sm text-muted">Ver meu perfil</span>
            </span>
            <ChevronRight className="size-5 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/courses" className="lift group flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card hover:bg-surface-2">
            <span aria-hidden className="text-3xl">{course.flag}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Estudando {course.name.toLowerCase()}</span>
              <span className="block text-sm text-brand">Trocar idioma</span>
            </span>
            <ChevronRight className="size-5 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </header>
      <SettingsForm
        accents={course.accents}
        lang={course.lang}
        reminders={<PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />}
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
      <AccountZone username={user.username} />
    </div>
  );
}
