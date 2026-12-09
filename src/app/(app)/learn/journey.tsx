"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookOpen, Brain, Briefcase, Check, ChevronDown, Lock, Mic, Play, Sparkles } from "lucide-react";
import { LEVEL_NAMES } from "@/lib/levels";
import { cn } from "@/lib/utils";

export type LessonState = "done" | "current" | "open" | "locked";
export type JourneyLevel = {
  level: string;
  done: number;
  total: number;
  units: { id: string; number: number; title: string; goal: string; lessons: { id: string; title: string; state: LessonState }[] }[];
};
export type Hero = { lessonId: string; lessonTitle: string; unitTitle: string; level: string; unitDone: number; unitTotal: number } | null;

const ease = [0.2, 0.8, 0.2, 1] as const;

/** Circular progress that draws itself in. */
function Ring({ value, size = 64, stroke = 7, className, children }: { value: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const v = Math.min(1, Math.max(0, value));
  return (
    <span className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeOpacity={v > 0 ? 1 : 0}
          initial={{ pathLength: reduce ? v : 0 }}
          animate={{ pathLength: v }}
          transition={{ duration: 1.1, ease, delay: 0.2 }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

const tile = "group relative overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-card transition-transform hover:-translate-y-0.5 md:p-6";

export function Bento({ hero, todayXp, goal, due }: { hero: Hero; todayXp: number; goal: number; due: number }) {
  const items = [
    <Link key="hero" href={hero ? `/lesson/${hero.lessonId}` : "/daily"} aria-label={hero ? "Continuar a lição atual" : "Começar lição diária"} className="lift group relative col-span-2 row-span-2 flex min-h-64 flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-7 text-white md:p-9 shadow-card">
      <motion.span aria-hidden className="absolute -right-10 -top-10 size-48 rounded-full bg-white/15" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
      <motion.span aria-hidden className="absolute -bottom-16 left-10 size-40 rounded-full bg-white/10" animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-widest opacity-80">{hero ? `${hero.level} · ${hero.unitTitle}` : "Tudo em dia"}</p>
        <h2 className="mt-2 text-3xl font-bold leading-tight md:text-4xl">{hero ? hero.lessonTitle : "Lição diária"}</h2>
      </div>
      <div className="relative flex items-end justify-between gap-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-display font-extrabold text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform group-hover:translate-x-1">
          {hero ? "Continuar" : "Começar"} <ArrowRight className="size-5" />
        </span>
        {hero && (
          <Ring value={hero.unitDone / hero.unitTotal} size={72} className="text-white">
            <span className="text-sm font-extrabold">
              {hero.unitDone}/{hero.unitTotal}
            </span>
          </Ring>
        )}
      </div>
    </Link>,
    <Link key="goal" href="/daily" className={tile}>
      <Ring value={todayXp / goal} size={52} stroke={6} className="text-brand">
        <Sparkles className="size-5" />
      </Ring>
      <p className="mt-4 font-display text-lg font-extrabold">Lição diária</p>
      <p className="mt-0.5 text-sm text-muted">{todayXp >= goal ? "Meta batida! 🎉" : `${todayXp}/${goal} XP hoje`}</p>
    </Link>,
    <Link key="review" href="/review" className={tile}>
      <span className="grid size-[52px] place-items-center rounded-2xl bg-brand-soft text-brand">
        <Brain className="size-6" />
      </span>
      <p className="mt-4 font-display text-lg font-extrabold">Revisão</p>
      <p className="mt-0.5 text-sm text-muted">{due ? `${due} palavra${due > 1 ? "s" : ""} esperando` : "Nada pendente"}</p>
      {due > 0 && <span className="absolute right-4 top-4 size-3 animate-ping rounded-full bg-fire" aria-hidden />}
    </Link>,
    <Link key="tracks" href="/tracks" className={tile}>
      <span className="grid size-[52px] place-items-center rounded-2xl bg-[oklch(0.9_0.08_85)] text-[oklch(0.45_0.12_85)]">
        <Briefcase className="size-6" />
      </span>
      <p className="mt-4 font-display text-lg font-extrabold">Profissão</p>
      <p className="mt-0.5 text-sm text-muted">Vocabulário da sua área</p>
    </Link>,
    <Link key="speak" href="/speak" className={tile}>
      <span className="grid size-[52px] place-items-center rounded-2xl bg-[oklch(0.9_0.07_160)] text-[oklch(0.45_0.12_160)]">
        <Mic className="size-6" />
      </span>
      <p className="mt-4 font-display text-lg font-extrabold">Pronúncia</p>
      <p className="mt-0.5 text-sm text-muted">Fale e receba nota</p>
    </Link>,
  ];
  return (
    <motion.div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:gap-5" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
      {items.map((el, i) => (
        <motion.div
          key={i}
          className={i === 0 ? "col-span-2 row-span-2 grid" : "grid"}
          variants={{ hidden: { opacity: 0, y: 18, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease } } }}
        >
          {el}
        </motion.div>
      ))}
    </motion.div>
  );
}

/** Level chips that follow the scroll and jump between chapters. */
function LevelRail({ levels }: { levels: JourneyLevel[] }) {
  const [active, setActive] = useState<string | undefined>(levels[0]?.level);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.getAttribute("data-level") ?? undefined)),
      { rootMargin: "-30% 0px -60% 0px" },
    );
    document.querySelectorAll("[data-level]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-label="Níveis" className="sticky top-16 z-10 -mx-5 mb-8 border-b border-border bg-bg/85 px-5 py-3 md:top-20 md:-mx-10 md:px-10 backdrop-blur">
      <ul className="flex gap-2 overflow-x-auto">
        {levels.map((l) => {
          const pct = l.total ? l.done / l.total : 0;
          return (
            <li key={l.level}>
              <a
                href={`#nivel-${l.level}`}
                aria-current={active === l.level ? "location" : undefined}
                className={cn(
                  "relative flex items-center gap-2 overflow-hidden rounded-full border-2 px-4 py-1.5 font-display text-sm font-extrabold transition-colors",
                  active === l.level ? "border-brand bg-brand text-brand-fg" : "border-border bg-surface text-muted hover:text-fg",
                )}
              >
                {l.level}
                <span className="h-1.5 w-8 overflow-hidden rounded-full bg-current/20" aria-hidden>
                  <span className="fill-in block h-full rounded-full bg-current" style={{ width: `${pct * 100}%` }} />
                </span>
                <span className="sr-only">
                  {l.done} de {l.total} lições
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Stone({ lesson, index }: { lesson: JourneyLevel["units"][number]["lessons"][number]; index: number }) {
  const locked = lesson.state === "locked";
  return (
    <li className="flex w-24 shrink-0 flex-col items-center text-center">
      <Link
        href={locked ? "#" : `/lesson/${lesson.id}`}
        aria-disabled={locked}
        tabIndex={locked ? -1 : undefined}
        aria-label={`${lesson.title}${lesson.state === "done" ? " (concluída)" : locked ? " (bloqueada)" : ""}`}
        className={cn(
          "relative z-10 grid size-16 place-items-center rounded-2xl border-2 transition-transform hover:-translate-y-1 hover:rotate-3",
          lesson.state === "done" && "border-transparent bg-fire text-white shadow-[0_6px_20px_-6px_var(--fire)]",
          lesson.state === "current" && "border-brand bg-brand text-brand-fg shadow-[0_0_0_6px_var(--brand-soft)]",
          lesson.state === "open" && "border-brand/40 bg-brand-soft text-brand",
          locked && "pointer-events-none border-border bg-surface-2 text-muted",
        )}
      >
        {lesson.state === "current" && <span aria-hidden className="absolute inset-0 animate-ping rounded-2xl bg-brand/30" />}
        {lesson.state === "done" ? <Check className="size-7" strokeWidth={3} /> : locked ? <Lock className="size-5" /> : lesson.state === "current" ? <Play className="size-6 fill-current" /> : <span className="font-display text-lg font-extrabold">{index + 1}</span>}
      </Link>
      <span className={cn("mt-3 line-clamp-2 text-xs font-semibold leading-snug [overflow-wrap:anywhere]", locked && "text-muted")}>{lesson.title}</span>
    </li>
  );
}

type Unit = JourneyLevel["units"][number];

function UnitCard({ u }: { u: Unit }) {
  const reduce = useReducedMotion();
  const done = u.lessons.filter((x) => x.state === "done").length;
  const complete = done === u.lessons.length;
  const locked = u.lessons.every((x) => x.state === "locked");
  const [open, setOpen] = useState(!complete && !locked);
  const fill = u.lessons.length > 1 ? Math.max(0, done - 0.5) / (u.lessons.length - 1) : 0;
  return (
    <motion.article
      aria-labelledby={`${u.id}-title`}
      className={cn("min-w-0 rounded-[2rem] border border-border bg-surface shadow-card", open ? "p-6 md:p-8" : "px-5 py-4 md:px-6", locked && !open && "bg-surface/60")}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease }}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {!open && (
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", complete ? "bg-fire text-white" : "bg-surface-2 text-muted")} aria-hidden>
              {complete ? <Check className="size-5" strokeWidth={3} /> : <Lock className="size-4" />}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-lang-en">
              Unidade {u.number} · {done}/{u.lessons.length}
            </p>
            <h3 id={`${u.id}-title`} className={cn("font-bold", open ? "mt-1 text-2xl" : "truncate text-lg", locked && !open && "text-muted")}>
              {u.title}
            </h3>
            {open && <p className="mt-1 text-muted">{u.goal}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {open && (
            <Link href={`/unit/${u.id}`} aria-label={`Guia da unidade ${u.title}`} className="inline-flex items-center gap-1 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-2">
              <BookOpen className="size-4" /> Guia
            </Link>
          )}
          {(complete || locked) && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={`${open ? "Recolher" : "Ver"} lições de ${u.title}`}
              className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
            >
              <ChevronDown className={cn("size-5 transition-transform", open && "rotate-180")} />
            </button>
          )}
        </div>
      </header>
      {open && (
        <div className="relative mt-6 -mx-2 overflow-x-auto">
          <div className="relative mx-auto w-max px-2 py-3">
            <span aria-hidden className="absolute left-14 right-14 top-11 h-1.5 rounded-full bg-surface-2" />
            <motion.span
              aria-hidden
              className="absolute left-14 right-14 top-11 h-1.5 origin-left rounded-full bg-gradient-to-r from-fire to-fire-2"
              initial={{ scaleX: reduce ? fill : 0 }}
              whileInView={{ scaleX: fill }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease, delay: 0.2 }}
            />
            <ol className="relative flex gap-4">
              {u.lessons.map((lesson, i) => (
                <Stone key={lesson.id} lesson={lesson} index={i} />
              ))}
            </ol>
          </div>
        </div>
      )}
    </motion.article>
  );
}

export function Journey({ levels }: { levels: JourneyLevel[] }) {
  return (
    <>
      <LevelRail levels={levels} />
      {levels.map((l, li) => {
        const isLocked = (x: JourneyLevel) => x.units.every((u) => u.lessons.every((y) => y.state === "locked"));
        const locked = isLocked(l);
        // The weekly exam moves at most one level, so only the next locked level gets the exam link.
        const nextUp = locked && li > 0 && !isLocked(levels[li - 1]);
        const pct = l.total ? Math.round((l.done / l.total) * 100) : 0;
        return (
          <section key={l.level} id={`nivel-${l.level}`} data-level={l.level} className="mb-16 scroll-mt-36 md:mb-20" aria-label={`Nível ${l.level}`}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div className="flex items-baseline gap-4">
                <h2 className="font-display text-6xl font-extrabold text-brand/25 md:text-7xl">{l.level}</h2>
                <div>
                  <p className="font-display text-lg font-extrabold">{LEVEL_NAMES[l.level] ?? l.level}</p>
                  <p className="text-sm font-semibold text-muted">
                    {l.done}/{l.total} lições
                  </p>
                </div>
              </div>
              <div className="grid w-full gap-1 sm:w-48">
                <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <div className="fill-in h-full rounded-full bg-gradient-to-r from-fire to-fire-2" style={{ width: `${pct}%` }} />
                </div>
                {nextUp ? (
                  <Link href="/exam" className="text-right text-xs font-semibold text-brand hover:underline">
                    Já sabe? A prova semanal pode liberar →
                  </Link>
                ) : locked ? (
                  <p className="text-right text-xs font-semibold text-muted">Bloqueado</p>
                ) : (
                  <p className="text-right text-xs font-semibold text-muted tabular-nums">{pct}%</p>
                )}
              </div>
            </div>
            <div className="grid gap-4">
              {l.units.map((u) => (
                <UnitCard key={u.id} u={u} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
