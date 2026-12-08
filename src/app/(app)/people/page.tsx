import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, ClipboardCheck, Crown, Flag, Sparkles, Users, Zap } from "lucide-react";
import { FollowButton } from "@/components/social/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { courseInfo } from "@/lib/courses";
import { cn } from "@/lib/utils";
import { followCounts, friendsFeed, suggestions, weeklyRanking, type FeedItem } from "@/server/services/social";
import { getViewer } from "@/server/services/user";
import { PeopleSearch } from "./people-search";

export const metadata: Metadata = { title: "Pessoas" };
const rel = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
function ago(d: Date) {
  const m = Math.round((d.getTime() - Date.now()) / 60000);
  return Math.abs(m) < 60 ? rel.format(m, "minute") : Math.abs(m) < 1440 ? rel.format(Math.round(m / 60), "hour") : rel.format(Math.round(m / 1440), "day");
}

const KIND: Record<FeedItem["kind"], { icon: typeof BookOpen; tone: string }> = {
  lesson: { icon: BookOpen, tone: "bg-brand-soft text-brand" },
  unit: { icon: Flag, tone: "bg-success-soft text-success" },
  achievement: { icon: Award, tone: "bg-fire/15 text-fire" },
  exam: { icon: ClipboardCheck, tone: "bg-warn/20 text-warn" },
};
const MEDAL = ["bg-gradient-to-br from-[#ffd35c] to-[#e09b1a] text-white", "bg-gradient-to-br from-[#d6dbe4] to-[#8d96a8] text-white", "bg-gradient-to-br from-[#c98a5a] to-[#8a5a3a] text-white"];

export default async function PeoplePage() {
  const v = await getViewer();
  const [sugg, feed, ranking, counts] = await Promise.all([suggestions(v.user.id), friendsFeed(v.user.id), weeklyRanking(v.user.id, v.user.timezone), followCounts(v.user.id)]);
  const top = Math.max(1, ranking[0]?.xp ?? 0);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 md:gap-10">
      <header className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Pessoas</h1>
          <p className="text-muted">Estudar junto rende mais. Siga quem aprende com você e acompanhe o ritmo.</p>
        </div>
        <div className="flex gap-3">
          <Link href={`/profile/${v.user.username}/following`} className="rounded-2xl border border-border bg-surface px-5 py-3 shadow-card transition-colors hover:border-brand">
            <p className="font-display text-2xl font-extrabold tabular-nums">{counts.following}</p>
            <p className="text-xs text-muted">seguindo</p>
          </Link>
          <Link href={`/profile/${v.user.username}/followers`} className="rounded-2xl border border-border bg-surface px-5 py-3 shadow-card transition-colors hover:border-brand">
            <p className="font-display text-2xl font-extrabold tabular-nums">{counts.followers}</p>
            <p className="text-xs text-muted">{counts.followers === 1 ? "seguidor" : "seguidores"}</p>
          </Link>
        </div>
      </header>

      <PeopleSearch />

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="grid gap-8">
          {sugg.length > 0 && (
            <section className="grid gap-4">
              <h2 className="flex items-center gap-2 text-xl font-bold"><Sparkles className="size-5 text-brand" /> Sugestões para você</h2>
              <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-3">
                {sugg.map((u, i) => (
                  <li key={u.id} className={cn("w-56 shrink-0 snap-start md:w-auto", i >= 6 && "md:hidden")}>
                    <Card className="grid h-full justify-items-center gap-3 p-5 text-center">
                      <Link href={`/profile/${u.username}`} className="grid justify-items-center gap-2">
                        <Avatar name={u.name} src={u.image} size={64} className="size-16" />
                        <span className="w-full min-w-0">
                          <span className="block truncate font-bold">{u.name}</span>
                          <span className="block truncate text-sm text-muted">@{u.username}</span>
                        </span>
                      </Link>
                      <div className="flex min-h-6 flex-wrap justify-center gap-1.5">
                        {u.followsYou && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">segue você</span>}
                        {u.courses.map((c) => (
                          <span key={c.courseId} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold">
                            {courseInfo(c.courseId).flag} {c.level}
                          </span>
                        ))}
                      </div>
                      <div className="mt-auto">
                        <FollowButton userId={u.id} following={u.isFollowing} />
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="grid gap-4">
            <h2 className="text-xl font-bold">Atividade de quem você segue</h2>
            {feed.length ? (
              <Card className="p-2 md:p-3">
                <ol className="grid">
                  {feed.map((f) => {
                    const K = KIND[f.kind];
                    return (
                      <li key={f.id} className="relative flex gap-3 rounded-2xl p-3 hover:bg-surface-2">
                        <span className="relative shrink-0">
                          <Avatar name={f.user.name} src={f.user.image} size={40} className="size-10" />
                          <span className={cn("absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-surface", K.tone)}>
                            <K.icon className="size-3" aria-hidden />
                          </span>
                        </span>
                        <p className="min-w-0 flex-1 text-sm leading-relaxed">
                          <Link href={`/profile/${f.user.username}`} className="font-bold hover:text-brand">{f.user.name}</Link> {f.text}
                          <time className="block text-xs text-muted" dateTime={f.at.toISOString()}>{ago(f.at)}</time>
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </Card>
            ) : (
              <Card className="grid justify-items-center gap-2 py-10 text-center text-muted">
                <Users className="size-8" />
                <p>Siga pessoas para ver as lições, provas e conquistas delas aqui.</p>
              </Card>
            )}
          </section>
        </div>

        <aside className="order-first grid gap-4 lg:sticky lg:top-28 lg:order-none">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Crown className="size-5 text-warn" /> Ranking da semana</h2>
          <Card className="grid gap-1 p-3">
            {ranking.map((r, i) => (
              <Link key={r.id} href={`/profile/${r.username}`} className={cn("grid grid-cols-[1.75rem_auto_1fr] items-center gap-3 rounded-2xl p-2.5", r.isSelf ? "bg-brand-soft" : "hover:bg-surface-2")}>
                <span className={cn("grid size-7 place-items-center rounded-full text-xs font-extrabold tabular-nums", MEDAL[i] ?? "bg-surface-2 text-muted")}>{i + 1}</span>
                <Avatar name={r.name} src={r.image} size={36} className="size-9" />
                <span className="grid min-w-0 gap-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-semibold">{r.isSelf ? "Você" : r.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-bold tabular-nums text-brand"><Zap className="size-3.5 fill-brand" />{r.xp}</span>
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-gradient-to-r from-brand to-fire-2" style={{ width: `${(r.xp / top) * 100}%` }} />
                  </span>
                </span>
              </Link>
            ))}
            {ranking.length < 2 && <p className="p-2 text-sm text-muted">Siga alguém para disputar o ranking. Conta o XP dos últimos 7 dias.</p>}
          </Card>
        </aside>
      </div>
    </div>
  );
}
