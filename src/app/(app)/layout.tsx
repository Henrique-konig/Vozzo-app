import Link from "next/link";
import { redirect } from "next/navigation";
import { Zap } from "lucide-react";
import { FeedbackPrefs } from "@/components/feedback-prefs";
import { Logo } from "@/components/logo";
import { StreakFlame } from "@/components/gamification/streak-flame";
import { ThemeToggle } from "@/components/theme-toggle";
import { NavLinks } from "@/components/nav-links";
import { getViewer } from "@/server/services/user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v.user.onboarded) redirect("/onboarding");
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl">
      <FeedbackPrefs on={v.user.soundOn} />
      <aside style={{ viewTransitionName: "app-side" }} className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col gap-8 border-r border-border px-6 py-8 md:flex">
        <Link href="/learn" aria-label="Vozzo — início">
          <Logo />
        </Link>
        <NavLinks variant="side" username={v.user.username} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header style={{ viewTransitionName: "app-header" }} className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-bg/80 h-16 px-5 backdrop-blur md:h-20 md:px-10">
          <Link href="/learn" className="md:hidden" aria-label="Início">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-4">
            <Link href={`/profile/${v.user.username}#calendario`} className="rounded-lg px-1">
              <StreakFlame status={v.streak.status} count={v.streak.current} />
            </Link>
            <span className="inline-flex items-center gap-1 font-display font-extrabold text-brand tabular-nums" title="XP de hoje / meta">
              <Zap className="size-5 fill-brand" aria-hidden />
              {v.todayXp}/{v.user.dailyXpGoal}
              <span className="sr-only">XP hoje</span>
            </span>
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 px-5 py-8 md:px-10 md:py-14">{children}</main>
      </div>
      <nav style={{ viewTransitionName: "app-tabs" }} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden" aria-label="Principal">
        <NavLinks variant="bottom" username={v.user.username} />
      </nav>
    </div>
  );
}
