import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { connections } from "@/server/services/social";
import { getViewer } from "@/server/services/user";
import { PersonRow } from "../../../people/people-search";

const LISTS = { followers: "Seguidores", following: "Seguindo" } as const;
type List = keyof typeof LISTS;
const isList = (l: string): l is List => l in LISTS;

export async function generateMetadata({ params }: { params: Promise<{ username: string; list: string }> }): Promise<Metadata> {
  const { username, list } = await params;
  return { title: `${isList(list) ? LISTS[list] : ""} · @${username}` };
}

export default async function ConnectionsPage({ params }: { params: Promise<{ username: string; list: string }> }) {
  const { username, list } = await params;
  if (!isList(list)) notFound();
  const v = await getViewer();
  const c = await connections(username, v.user.id, list);
  if (!c) notFound();
  const self = c.user.id === v.user.id;

  return (
    <div className="mx-auto grid max-w-3xl gap-6 md:gap-8">
      <div className="grid gap-1">
        <Link href={`/profile/${c.user.username}`} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand">
          <ArrowLeft className="size-4" /> {c.user.name}
        </Link>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">@{c.user.username}</h1>
      </div>

      <nav className="grid grid-cols-2 rounded-2xl bg-surface-2 p-1" aria-label="Listas">
        {(Object.keys(LISTS) as List[]).map((l) => (
          <Link
            key={l}
            href={`/profile/${c.user.username}/${l}`}
            aria-current={l === list ? "page" : undefined}
            className={cn("rounded-xl py-2.5 text-center font-semibold transition-colors", l === list ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg")}
          >
            <span className="tabular-nums">{c.counts[l]}</span> {l === "followers" && c.counts[l] === 1 ? "seguidor" : LISTS[l].toLowerCase()}
          </Link>
        ))}
      </nav>

      {c.hidden ? (
        <Card className="flex items-center gap-3 text-muted">
          <Lock className="size-5" /> Este perfil é privado.
        </Card>
      ) : c.people.length ? (
        <ul className="grid gap-2">
          {c.people.map((u) => <PersonRow key={u.id} user={u} isSelf={u.id === v.user.id} />)}
        </ul>
      ) : (
        <Card className="grid justify-items-center gap-3 py-10 text-center text-muted">
          <p>{list === "followers" ? (self ? "Ninguém segue você ainda." : "Ninguém segue esta pessoa ainda.") : self ? "Você ainda não segue ninguém." : "Esta pessoa ainda não segue ninguém."}</p>
          {self && <Link href="/people" className="font-semibold text-brand hover:underline">Encontrar pessoas</Link>}
        </Card>
      )}
    </div>
  );
}
