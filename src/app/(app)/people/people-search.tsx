"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { FollowButton } from "@/components/social/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { searchPeopleAction } from "@/server/actions/social";

type Person = { id: string; username: string; name: string; image: string | null; isFollowing: boolean };

export function PersonRow({ user, isSelf = false }: { user: Person; isSelf?: boolean }) {
  return (
    <li>
      <Card className="flex items-center gap-3 p-3">
        <Avatar name={user.name} src={user.image} size={40} />
        <Link href={`/profile/${user.username}`} className="min-w-0 flex-1">
          <p className="truncate font-bold">{user.name}</p>
          <p className="truncate text-sm text-muted">@{user.username}</p>
        </Link>
        {isSelf ? <span className="px-3 text-sm text-muted">você</span> : <FollowButton userId={user.id} following={user.isFollowing} />}
      </Card>
    </li>
  );
}

export function PeopleSearch() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      const r = await searchPeopleAction(q);
      if (r.ok) {
        setResults(r.data);
        setError(null);
      } else setError(r.error);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="grid gap-3">
      <label className="relative">
        <span className="sr-only">Buscar pessoas</span>
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <Input className="h-14 rounded-2xl pl-12 text-base" placeholder="Buscar por nome ou @usuário" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      {q.trim().length >= 2 && results && (
        <ul className="grid gap-2" aria-live="polite">
          {results.map((u) => <PersonRow key={u.id} user={u} />)}
          {!results.length && <p className="text-muted">Ninguém encontrado.</p>}
        </ul>
      )}
    </div>
  );
}
