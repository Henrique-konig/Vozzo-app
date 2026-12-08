import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Crown, Flame, Lock, Settings, Sparkles, Trophy, Zap } from "lucide-react";
import { ActivityCalendar } from "@/components/gamification/activity-calendar";
import { BadgeShelf } from "@/components/gamification/badge-shelf";
import { CountUp } from "@/components/gamification/count-up";
import { SkillRadar } from "@/components/gamification/radar";
import { FollowButton } from "@/components/social/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { courseInfo } from "@/lib/courses";
import { cn } from "@/lib/utils";
import { achievements as allAchievements } from "@/server/services/achievements";
import { publicProfile } from "@/server/services/social";
import { getViewer } from "@/server/services/user";
import { localDate } from "@/server/domain/dates";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

const SKILL_PT: Record<string, string> = { VOCABULARY: "Vocabulário", GRAMMAR: "Gramática", READING: "Leitura", LISTENING: "Escuta", WRITING: "Escrita", SPEAKING: "Fala" };

function Stat({ icon, value, label, tone }: { icon: React.ReactNode; value: number; label: string; tone: string }) {
  return (
    <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:gap-4 md:p-6">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl sm:size-12", tone)}>{icon}</span>
      <div className="min-w-0">
        <CountUp value={value} className="block font-display text-2xl font-extrabold tabular-nums md:text-3xl" />
        <p className="text-sm text-muted">{label}</p>
      </div>
    </Card>
  );
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const v = await getViewer();
  const p = await publicProfile(username, v.user.id);
  if (!p) notFound();

  const since = !p.hidden && new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(p.createdAt);
  const activeDays = p.hidden ? 0 : p.activity.filter((d) => d.xp > 0).length;
  const [lastExam, prevExam] = p.hidden ? [] : p.exams;

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:gap-10">
      <header className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
        <div aria-hidden className="relative h-28 bg-gradient-to-br from-brand via-brand to-fire-2 md:h-40">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgb(255_255_255/0.25),transparent_55%),radial-gradient(circle_at_85%_-20%,rgb(255_255_255/0.2),transparent_50%)]" />
        </div>
        <div className="grid gap-5 px-6 pb-6 md:px-8 md:pb-8">
          <div className="relative -mt-12 flex items-end gap-4 md:-mt-16">
            <Avatar name={p.name} src={p.image} size={112} className="size-24 shrink-0 ring-4 ring-surface md:size-28" />
            <div className="ml-auto pb-1">
              {p.isSelf ? (
                <Link href="/settings" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Settings className="size-4" /> Editar perfil
                </Link>
              ) : (
                <FollowButton userId={p.id} following={!!p.isFollowing} />
              )}
            </div>
          </div>
          <div className="grid gap-1">
            <h1 className="truncate text-3xl font-bold tracking-tight md:text-4xl">{p.name}</h1>
            <p className="text-muted">@{p.username}{since && <> · desde {since}</>}</p>
          </div>
          {!p.hidden && (
            <>
              {p.bio && <p className="max-w-prose text-lg">{p.bio}</p>}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <Link href={`/profile/${p.username}/followers`} className="rounded-lg hover:text-brand"><b className="text-base">{p.followers}</b> <span className="text-muted">{p.followers === 1 ? "seguidor" : "seguidores"}</span></Link>
                <Link href={`/profile/${p.username}/following`} className="rounded-lg hover:text-brand"><b className="text-base">{p.following}</b> <span className="text-muted">seguindo</span></Link>
                {p.courses.map((c) => {
                  const info = courseInfo(c.courseId);
                  return (
                    <span key={c.courseId} className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-2 pr-3 font-semibold">
                      <span className="text-lg leading-none">{info.flag}</span> {info.name}
                      <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-brand-fg">{c.level}</span>
                    </span>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </header>

      {p.hidden ? (
        <Card className="flex items-center gap-3 text-muted">
          <Lock className="size-5" /> Este perfil é privado.
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            <Stat icon={<Flame className={cn("size-6", p.streak.status === "lit" ? "fill-fire text-fire" : "text-fire")} />} value={p.streak.current} label="sequência" tone="bg-fire/15" />
            <Stat icon={<Crown className="size-6 text-warn" />} value={p.streak.longest} label="recorde" tone="bg-warn/20" />
            <Stat icon={<Zap className="size-6 fill-brand text-brand" />} value={p.totalXp} label="XP total" tone="bg-brand-soft" />
            <Stat icon={<CalendarDays className="size-6 text-success" />} value={activeDays} label="dias ativos" tone="bg-success-soft" />
          </div>

          <Card className="grid gap-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="flex items-center gap-2 text-xl font-bold"><Trophy className="size-5 text-fire" /> Conquistas</h2>
              <Link href={p.isSelf ? "/achievements" : "#"} className={cn("text-sm text-muted", p.isSelf && "hover:text-brand")}>
                {p.achievements.length} de {allAchievements.length}
              </Link>
            </div>
            {p.achievements.length ? (
              <BadgeShelf badges={p.achievements.map(({ id, title, description, icon, tier }) => ({ id, title, description, icon, tier }))} />
            ) : (
              <p className="flex items-center gap-2 text-muted"><Sparkles className="size-4" /> A primeira conquista chega com a primeira lição.</p>
            )}
          </Card>

          <Card id="calendario" className="grid gap-4">
            <h2 className="text-xl font-bold">Atividade</h2>
            <ActivityCalendar days={p.activity} today={localDate(new Date(), v.user.timezone)} />
          </Card>

          {lastExam && (
            <Card className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-center">
              <div className="grid gap-2">
                <h2 className="text-xl font-bold">Habilidades</h2>
                <p className="text-sm text-muted">Pela última prova semanal ({lastExam.week}){prevExam && ". A linha tracejada é a semana anterior"}.</p>
                <p className="mt-2 font-display text-5xl font-extrabold text-brand">{Math.round(lastExam.score * 100)}%</p>
                <p className="text-sm text-muted">nota · nível {lastExam.level}</p>
              </div>
              <SkillRadar scores={lastExam.skills ?? {}} previous={prevExam?.skills} />
            </Card>
          )}

          {p.exams.length > 1 && (
            <Card>
              <h2 className="mb-4 text-xl font-bold">Boletim</h2>
              <ul className="grid gap-3">
                {p.exams.map((e) => {
                  const best = Object.entries(e.skills ?? {}).sort((a, b) => b[1] - a[1])[0];
                  const pct = Math.round(e.score * 100);
                  return (
                    <li key={e.week} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
                      <span className="text-muted">{e.week}</span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                        <span className="block h-full rounded-full bg-gradient-to-r from-brand to-fire-2" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-28 text-right"><b>{pct}%</b> <span className="text-muted">· {e.level}{best ? ` · ${SKILL_PT[best[0]]}` : ""}</span></span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
