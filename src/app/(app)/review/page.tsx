import type { Metadata } from "next";
import { CountUp } from "@/components/ui/count-up";
import Link from "next/link";
import { ArrowRight, Brain, CheckCircle2, ChevronDown, FileText, Flame, Map as MapIcon, Mic, NotebookPen, Sparkles } from "lucide-react";
import { Md } from "@/lib/md";
import { commonErrorsFor } from "@/server/content";
import { memoryMap, mistakeNotebook, weekMistakesCount } from "@/server/services/review";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/server/services/user";

export const metadata: Metadata = { title: "Revisão" };

const SHOWN = 3;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const tagLabel = (tag: string) => {
  const t = tag.replace(/[-_]/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const FREE = [
  { href: "/journal", label: "Diário", hint: "Escreva e receba correção", icon: NotebookPen },
  { href: "/speak", label: "Pronúncia", hint: "Fale e veja sua nota", icon: Mic },
  { href: "/import", label: "Importar", hint: "Leia o que você gosta", icon: FileText },
];

export default async function ReviewPage() {
  const v = await getViewer();
  const [mem, notebook, weekMistakes] = await Promise.all([memoryMap(v.user.id, v.courseId, v.user.timezone), mistakeNotebook(v.user.id, v.courseId), weekMistakesCount(v.user.id, v.courseId)]);
  const active = mem.items.filter((i) => !i.suspended);
  const mastered = mem.items.filter((i) => i.mastered).length;
  const fading = active.filter((i) => i.strength < 80).length; // same cut as /memory
  const errors = new Map(commonErrorsFor(v.courseId).map((e) => [e.key, e]));
  const next = mem.forecast.slice(1).findIndex((f) => f.count > 0);
  const nextDay = next < 0 ? null : { inDays: next + 1, count: mem.forecast[next + 1].count };
  const mistakes = notebook.reduce((n, g) => n + g.entries.length, 0);

  const stats = [
    { label: "dominadas", value: mastered, icon: Sparkles, tone: "bg-success-soft text-success" },
    { label: "enfraquecendo", value: fading, icon: Flame, tone: "bg-fire/15 text-fire" },
    { label: "palavras", value: mem.items.length, icon: Brain, tone: "bg-brand-soft text-brand" },
  ];

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:gap-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Revisão</h1>
        <p className="mt-1 text-muted">Revise no momento certo para não esquecer, e aprenda com seus erros.</p>
      </header>

      {mem.dueNow > 0 ? (
        <Link
          href="/practice"
          className="lift group relative grid gap-5 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-7 text-white shadow-card md:p-9"
        >
          <span aria-hidden className="absolute -right-10 -top-10 size-44 rounded-full bg-white/15" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-widest opacity-80">Para revisar agora</p>
            <p className="mt-1 font-display text-5xl font-extrabold tabular-nums md:text-6xl"><CountUp value={mem.dueNow} /></p>
            <p className="font-semibold opacity-90">{mem.dueNow === 1 ? "palavra esperando por você" : "palavras esperando por você"}</p>
            {mem.forgettingTomorrow > 0 && (
              <p className="mt-3 text-sm opacity-90">Se esperar até amanhã, você começa a esquecer {plural(mem.forgettingTomorrow, "palavra", "palavras")}.</p>
            )}
          </div>
          <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 font-display font-extrabold text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform group-hover:translate-x-1">
            Revisar agora <ArrowRight className="size-5" aria-hidden />
          </span>
        </Link>
      ) : (
        <section className="grid gap-4 rounded-[2rem] border border-border bg-surface p-7 shadow-card md:grid-cols-[auto_1fr] md:items-center md:p-9">
          <span className="grid size-16 place-items-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="size-8" aria-hidden />
          </span>
          <div>
            <h2 className="text-2xl font-bold">Tudo revisado</h2>
            <p className="text-muted">
              {mem.items.length === 0
                ? "As palavras das suas lições aparecem aqui quando chegar a hora de revisar."
                : nextDay
                  ? `Próxima revisão ${nextDay.inDays === 1 ? "amanhã" : `em ${nextDay.inDays} dias`}: ${plural(nextDay.count, "palavra", "palavras")}.`
                  : "Nenhuma revisão marcada para esta semana."}
            </p>
            <Link href="/learn" className="mt-3 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
              Aprender algo novo <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      )}

      <section aria-label="Sua memória" className="reveal grid gap-3">
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-surface px-4 py-3 shadow-card">
              <span className={`grid size-8 place-items-center rounded-xl ${s.tone}`}>
                <s.icon className="size-4" aria-hidden />
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold tabular-nums md:text-3xl"><CountUp value={s.value} /></p>
              <p className="text-xs text-muted md:text-sm">{s.label}</p>
            </div>
          ))}
        </div>
        <Link href="/memory" className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
          <MapIcon className="size-4" aria-hidden /> Ver mapa da memória
        </Link>
      </section>

      <nav aria-label="Prática livre" className="grid gap-3">
        <h2 className="text-xl font-bold">Prática livre</h2>
        <div className="grid grid-cols-3 gap-3">
          {FREE.map((l) => (
            <Link key={l.href} href={l.href} className="group grid gap-2 rounded-2xl border border-border bg-surface p-4 shadow-card lift">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <l.icon className="size-5" aria-hidden />
              </span>
              <span className="font-bold">{l.label}</span>
              <span className="hidden text-sm text-muted sm:block">{l.hint}</span>
            </Link>
          ))}
        </div>
      </nav>

      <section aria-labelledby="nb" className="reveal grid gap-4">
        <div>
          <h2 id="nb" className="flex items-center gap-2 text-xl font-bold">
            <NotebookPen className="size-5" aria-hidden /> Caderno de erros
          </h2>
          <p className="text-sm text-muted">
            {notebook.length
              ? `${plural(mistakes, "erro", "erros")} em ${plural(notebook.length, "regra", "regras")}, das mais erradas para as menos.`
              : "Nada aqui ainda. Os exercícios que você errar aparecem agrupados por regra, com a explicação."}
          </p>
          {weekMistakes > 0 && (
            <Link href="/practice?erros=1" className={buttonVariants({ className: "mt-3" })}>
              Treinar erros da semana ({weekMistakes}) <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
        {notebook.map((g) => {
          const entry = (e: (typeof g.entries)[number]) => (
            <li key={e.exerciseId} className="grid gap-1 rounded-2xl bg-surface-2 p-3 text-sm">
              <p className="text-muted">{e.prompt}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1" lang={v.course.lang}>
                {e.given && (
                  <>
                    <span className="text-danger line-through decoration-2">{e.given}</span>
                    <ArrowRight className="size-3.5 text-muted" aria-label="correto:" />
                  </>
                )}
                <span className="font-semibold text-success">{e.correct}</span>
              </div>
              {e.errorKey && errors.get(e.errorKey) && (
                <p className="text-xs text-muted">
                  <Md text={errors.get(e.errorKey)!.title} />
                </p>
              )}
            </li>
          );
          return (
            <article key={g.tag} className="grid gap-3 rounded-3xl border border-border bg-surface p-5 shadow-card md:p-6">
              <header className="flex items-start justify-between gap-3">
                <h3 className="font-bold">{tagLabel(g.tag)}</h3>
                <span className="shrink-0 rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-bold text-danger tabular-nums">{plural(g.entries.length, "erro", "erros")}</span>
              </header>
              {(g.note || g.contrast) && (
                <div className="grid gap-1 rounded-2xl border-l-4 border-brand bg-brand-soft/50 px-4 py-3 text-sm">
                  {g.note && (
                    <p>
                      <Md text={g.note} />
                    </p>
                  )}
                  {g.contrast && (
                    <p className="text-muted">
                      <span aria-label="Em português:">🇧🇷</span> <Md text={g.contrast} />
                    </p>
                  )}
                </div>
              )}
              <ul className="grid gap-2">{g.entries.slice(0, SHOWN).map(entry)}</ul>
              {g.entries.length > SHOWN && (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-semibold text-brand">
                    Ver mais {g.entries.length - SHOWN} <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <ul className="mt-2 grid gap-2">{g.entries.slice(SHOWN).map(entry)}</ul>
                </details>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
