import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { friendsFeed, suggestions } from "@/server/services/social";
import { getViewer } from "@/server/services/user";
import { PeopleSearch, PersonRow } from "./people-search";

export const metadata: Metadata = { title: "Pessoas" };
const rel = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
function ago(d: Date) {
  const m = Math.round((d.getTime() - Date.now()) / 60000);
  return Math.abs(m) < 60 ? rel.format(m, "minute") : Math.abs(m) < 1440 ? rel.format(Math.round(m / 60), "hour") : rel.format(Math.round(m / 1440), "day");
}

export default async function PeoplePage() {
  const v = await getViewer();
  const [sugg, feed] = await Promise.all([suggestions(v.user.id), friendsFeed(v.user.id)]);
  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Pessoas</h1>
      <PeopleSearch />
      <section>
        <h2 className="mb-3 text-lg font-bold">Atividade de quem você segue</h2>
        {feed.length ? (
          <ul className="grid gap-2">
            {feed.map((f) => (
              <li key={f.id}>
                <Card className="flex items-center gap-3 p-3">
                  <Avatar name={f.user.name} src={f.user.image} size={36} />
                  <p className="flex-1 text-sm">
                    <Link href={`/profile/${f.user.username}`} className="font-bold hover:underline">{f.user.name}</Link> {f.text}
                  </p>
                  <time className="text-xs text-muted" dateTime={f.at.toISOString()}>{ago(f.at)}</time>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Siga pessoas para ver o progresso delas aqui.</p>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Sugestões</h2>
        <ul className="grid gap-2">
          {sugg.map((u) => <PersonRow key={u.id} user={u} />)}
          {!sugg.length && <p className="text-muted">Nenhuma sugestão por enquanto.</p>}
        </ul>
      </section>
    </div>
  );
}
