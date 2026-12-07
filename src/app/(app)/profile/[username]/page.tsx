import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Settings, Trophy, Zap } from "lucide-react";
import { ActivityCalendar } from "@/components/gamification/activity-calendar";
import { StreakFlame } from "@/components/gamification/streak-flame";
import { FollowButton } from "@/components/social/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { publicProfile } from "@/server/services/social";
import { getViewer } from "@/server/services/user";
import { localDate } from "@/server/domain/dates";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

const SKILL_PT: Record<string, string> = { VOCABULARY: "Vocabulário", GRAMMAR: "Gramática", READING: "Leitura", LISTENING: "Escuta", WRITING: "Escrita", SPEAKING: "Fala" };

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const v = await getViewer();
  const p = await publicProfile(username, v.user.id);
  if (!p) notFound();

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header className="flex items-center gap-4">
        <Avatar name={p.name} src={p.image} size={80} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{p.name}</h1>
          <p className="text-muted">@{p.username}</p>
        </div>
        {p.isSelf ? (
          <Link href="/settings" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Settings className="size-4" /> Editar
          </Link>
        ) : (
          <FollowButton userId={p.id} following={!!p.isFollowing} />
        )}
      </header>

      {p.hidden ? (
        <Card className="flex items-center gap-3 text-muted">
          <Lock className="size-5" /> Este perfil é privado.
        </Card>
      ) : (
        <>
          {p.bio && <p>{p.bio}</p>}
          <div className="flex gap-6 text-sm">
            <span><b>{p.followers}</b> seguidores</span>
            <span><b>{p.following}</b> seguindo</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="p-4 text-center"><StreakFlame status={p.streak.status} count={p.streak.current} className="justify-center text-2xl" /><p className="text-xs text-muted">sequência</p></Card>
            <Card className="p-4 text-center"><p className="font-display text-2xl font-extrabold">{p.streak.longest}</p><p className="text-xs text-muted">recorde</p></Card>
            <Card className="p-4 text-center"><p className="inline-flex items-center gap-1 font-display text-2xl font-extrabold text-brand"><Zap className="size-5 fill-brand" />{p.totalXp}</p><p className="text-xs text-muted">XP total</p></Card>
            <Card className="p-4 text-center"><p className="font-display text-2xl font-extrabold">{p.courses.map((c) => `🇺🇸 ${c.level}`).join(" ") || "—"}</p><p className="text-xs text-muted">nível CEFR</p></Card>
          </div>

          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Trophy className="size-5 text-fire" /> Conquistas</h2>
            {p.achievements.length ? (
              <ul className="flex flex-wrap gap-2">
                {p.achievements.slice(0, 12).map((a) => (
                  <li key={a.id} className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold" title={a.description}>{a.title}</li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Nenhuma ainda.</p>}
          </Card>

          <Card id="calendario">
            <h2 className="mb-3 font-bold">Atividade</h2>
            <ActivityCalendar days={p.activity} today={localDate(new Date(), v.user.timezone)} />
          </Card>

          {p.exams.length > 0 && (
            <Card>
              <h2 className="mb-3 font-bold">Boletim (provas semanais)</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-muted"><tr><th className="py-1">Semana</th><th>Nota</th><th>Nível</th><th className="hidden sm:table-cell">Melhor habilidade</th></tr></thead>
                <tbody>
                  {p.exams.map((e) => {
                    const best = Object.entries(e.skills ?? {}).sort((a, b) => b[1] - a[1])[0];
                    return (
                      <tr key={e.week} className="border-t border-border">
                        <td className="py-2">{e.week}</td>
                        <td className="font-semibold">{Math.round(e.score * 100)}%</td>
                        <td>{e.level}</td>
                        <td className="hidden sm:table-cell">{best ? SKILL_PT[best[0]] : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
