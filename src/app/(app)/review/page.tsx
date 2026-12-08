import type { Metadata } from "next";
import Link from "next/link";
import { Brain, FileText, Mic, NotebookPen } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Md } from "@/lib/md";
import { commonErrorsFor } from "@/server/content";
import { memoryMap, mistakeNotebook } from "@/server/services/review";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Revisão" };

export default async function ReviewPage() {
  const v = await getViewer();
  const [mem, notebook] = await Promise.all([memoryMap(v.user.id, v.courseId, v.user.timezone), mistakeNotebook(v.user.id, v.courseId)]);
  const mastered = mem.items.filter((i) => i.mastered).length;
  const weakening = mem.items.filter((i) => !i.suspended && i.strength < 70).length;
  const errors = new Map(commonErrorsFor(v.courseId).map((e) => [e.key, e]));

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Revisão</h1>
      <div className="grid grid-cols-3 gap-3 text-center">
        <Card className="p-4"><p className="font-display text-3xl font-extrabold text-success">{mastered}</p><p className="text-sm text-muted">dominadas</p></Card>
        <Card className="p-4"><p className="font-display text-3xl font-extrabold text-fire">{weakening}</p><p className="text-sm text-muted">enfraquecendo</p></Card>
        <Card className="p-4"><p className="font-display text-3xl font-extrabold text-brand">{mem.dueNow}</p><p className="text-sm text-muted">para revisar</p></Card>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/practice" className={buttonVariants({ size: "lg" })} aria-disabled={!mem.dueNow}>
          <Brain className="size-5" /> Revisar agora
        </Link>
        <Link href="/memory" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Ver mapa da memória
        </Link>
      </div>
      <nav aria-label="Prática livre" className="grid grid-cols-3 gap-3">
        {[
          { href: "/journal", label: "Diário", icon: NotebookPen },
          { href: "/speak", label: "Pronúncia", icon: Mic },
          { href: "/import", label: "Importar", icon: FileText },
        ].map((l) => (
          <Link key={l.href} href={l.href} className={buttonVariants({ variant: "outline", className: "h-auto flex-col py-3" })}>
            <l.icon className="size-6 text-brand" aria-hidden /> {l.label}
          </Link>
        ))}
      </nav>
      {mem.forgettingTomorrow > 0 && (
        <p className="rounded-xl bg-brand-soft p-4 font-semibold text-brand">Amanhã você vai começar a esquecer {mem.forgettingTomorrow} {mem.forgettingTomorrow === 1 ? "palavra" : "palavras"}. Uma revisão rápida hoje segura todas.</p>
      )}

      <section aria-labelledby="nb">
        <h2 id="nb" className="mb-3 flex items-center gap-2 text-xl font-bold">
          <NotebookPen className="size-5" /> Caderno de erros
        </h2>
        {!notebook.length && <p className="text-muted">Nada aqui ainda. Os exercícios que você errar aparecem agrupados por regra, com a explicação.</p>}
        <div className="grid gap-4">
          {notebook.map((g) => (
            <Card key={g.tag}>
              <h3 className="font-bold">{g.tag.replace(/-/g, " ")}</h3>
              {g.note && <p className="mt-1 text-sm"><Md text={g.note} /></p>}
              {g.contrast && <p className="mt-1 text-sm text-muted">🇧🇷 <Md text={g.contrast} /></p>}
              <ul className="mt-3 grid gap-2">
                {g.entries.map((e) => (
                  <li key={e.exerciseId} className="rounded-lg bg-surface-2 p-3 text-sm">
                    <p className="text-muted">{e.prompt}</p>
                    {e.given && <p className="text-danger line-through" lang={v.course.lang}>{e.given}</p>}
                    <p className="font-semibold" lang={v.course.lang}>{e.correct}</p>
                    {e.errorKey && errors.get(e.errorKey) && <p className="mt-1 text-xs text-muted"><Md text={errors.get(e.errorKey)!.title} /></p>}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
