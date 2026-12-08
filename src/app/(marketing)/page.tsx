import Link from "next/link";
import { ArrowRight, Brain, Briefcase, CalendarCheck, FileText, Flame, HeartOff, Languages, Mic, NotebookPen } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { COURSES, COURSE_IDS } from "@/lib/courses";
import { PROFESSIONS } from "@/lib/professions";
import { content } from "@/server/content";

const features = [
  { icon: HeartOff, title: "Errar não bloqueia", text: "Sem vidas, sem energia, sem corações. Errou? Aprende e segue. Nenhuma mecânica pune você para vender assinatura." },
  { icon: Languages, title: "Feito para brasileiros", text: "Cada regra mostra como difere do português e o erro típico de quem fala PT. \"I have 20 years\" nunca mais." },
  { icon: Brain, title: "Veja sua memória", text: "Um mapa mostra a força de cada palavra e quais você vai começar a esquecer amanhã. Revisão no momento certo (FSRS)." },
  { icon: CalendarCheck, title: "Prova semanal com nível CEFR", text: "Toda semana uma prova curta mede seu progresso por habilidade e recalibra seu nível de A1 a C2." },
  { icon: Briefcase, title: "O idioma do seu trabalho", text: "Trilhas por profissão: elétrica, TI, saúde, beleza, vendas, motorista e mais. O vocabulário certo para o seu dia a dia." },
  { icon: Mic, title: "Fale e receba nota", text: "Leia a frase em voz alta e veja palavra por palavra o que saiu bem e o que precisa de treino." },
  { icon: NotebookPen, title: "Diário com correção", text: "Escreva algumas linhas por dia e receba a correção com a explicação dos erros típicos de brasileiro." },
  { icon: FileText, title: "Aprenda com o que você lê", text: "Cole a letra de uma música ou uma notícia e veja quanto você já entende e quais palavras aparecem mais." },
];

const steps = [
  { title: "Descubra seu nível", text: "Um teste rápido de nivelamento libera o que você já sabe. Ou comece do zero." },
  { title: "Estude 5 a 15 minutos", text: "A lição diária mistura revisão do que você está esquecendo com conteúdo novo." },
  { title: "Suba de nível", text: "A prova da semana mostra seu avanço e libera o próximo nível quando você estiver pronto." },
];

export default function Landing() {
  const first = content.courses[COURSE_IDS[0]];
  const lessons = first ? first.unitIds.reduce((n, u) => n + content.units[u].lessonIds.length, 0) : 0;
  const stats = [
    { value: `${lessons}`, label: "lições por idioma" },
    { value: `${Object.keys(PROFESSIONS).length}`, label: "trilhas de profissão" },
    { value: "A1–C2", label: "do básico ao fluente" },
    { value: "R$ 0", label: "sem plano pago" },
  ];
  return (
    <div className="mx-auto max-w-6xl px-5">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Entrar
          </Link>
        </div>
      </header>

      <section className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-24">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
            Grátis · sem anúncios · do A1 ao C2
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.05] md:text-6xl">
            Um novo idioma,
            <br />
            <span className="bg-gradient-to-r from-brand to-fire-2 bg-clip-text text-transparent">um pouco por dia.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">
            Lições curtas montadas para você, revisão no momento em que você ia esquecer e uma prova semanal que mostra seu nível real.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              Começar agora <ArrowRight className="size-5" aria-hidden />
            </Link>
            <a href="#como-funciona" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Como funciona
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted" aria-label="Idiomas disponíveis">
            {COURSE_IDS.map((id) => (
              <li key={id} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                <span aria-hidden>{COURSES[id].flag}</span> {COURSES[id].name}
              </li>
            ))}
            <li className="px-1">e mais em breve</li>
          </ul>
        </div>
        <HeroCard />
      </section>

      <dl className="grid grid-cols-2 gap-3 pb-16 md:grid-cols-4 md:pb-24">
        {stats.map((x) => (
          <div key={x.label} className="rounded-2xl border border-border bg-surface px-5 py-4 text-center shadow-card">
            <dd className="font-display text-3xl font-extrabold tabular-nums md:text-4xl">{x.value}</dd>
            <dt className="text-sm text-muted">{x.label}</dt>
          </div>
        ))}
      </dl>

      <section id="como-funciona" aria-labelledby="how" className="scroll-mt-8 pb-16 md:pb-24">
        <h2 id="how" className="text-3xl font-bold tracking-tight md:text-4xl">Como funciona</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((x, i) => (
            <li key={x.title} className="relative rounded-3xl border border-border bg-surface p-6 shadow-card">
              <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand to-fire-2 font-display font-extrabold text-white">{i + 1}</span>
              <h3 className="mt-4 text-xl font-bold">{x.title}</h3>
              <p className="mt-2 text-muted">{x.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="feat" className="pb-16 md:pb-24">
        <h2 id="feat" className="text-3xl font-bold tracking-tight md:text-4xl">Por que o Vozzo</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl border border-border bg-surface p-6 shadow-card">
              <span className="mb-4 grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
                <f.icon className="size-6" aria-hidden />
              </span>
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative mb-16 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-8 text-center text-white shadow-card md:mb-24 md:p-14">
        <span aria-hidden className="absolute -left-10 -top-10 size-48 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-16 -right-10 size-56 rounded-full bg-white/10" />
        <h2 className="relative text-3xl font-bold md:text-5xl">Sua primeira lição leva 5 minutos.</h2>
        <p className="relative mx-auto mt-3 max-w-md opacity-90">Crie sua conta em segundos e comece agora. Grátis, sem anúncios e sem cartão.</p>
        <Link href="/login" className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-display text-lg font-extrabold text-brand shadow-[0_4px_0_0_rgb(0_0_0/0.2)] transition-transform hover:translate-x-1">
          Começar agora <ArrowRight className="size-5" aria-hidden />
        </Link>
      </section>

      <footer className="border-t border-border py-8 text-sm text-muted">
        Vozzo é um projeto pessoal, gratuito e não comercial. Dicionário com dados do Wiktionary (CC BY-SA).
      </footer>
    </div>
  );
}

function HeroCard() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/30 to-fire/30 blur-2xl" />
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-muted">Lição diária · 10 min</span>
          <span className="inline-flex items-center gap-1 font-bold text-fire">
            <Flame className="size-5 fill-fire" /> 12
          </span>
        </div>
        <p className="text-sm text-muted">Traduza</p>
        <p className="mb-4 text-2xl font-bold">Eu tenho 25 anos.</p>
        <div className="grid gap-3 rounded-xl border-2 border-danger bg-danger-soft p-3 text-sm">
          {[
            { flag: "🇬🇧", wrong: "I have 25 years.", right: "I'm 25 years old." },
            { flag: "🇩🇪", wrong: "Ich habe 25 Jahre.", right: "Ich bin 25 Jahre alt." },
          ].map((x) => (
            <div key={x.flag} className="flex gap-2">
              <span aria-hidden>{x.flag}</span>
              <div>
                <p className="font-semibold text-danger line-through">{x.wrong}</p>
                <p className="mt-0.5 font-semibold">{x.right}</p>
              </div>
            </div>
          ))}
          <p className="text-muted">
            Idade usa <em>ser</em> (<em>be</em>, <em>sein</em>), não <em>ter</em>: erro clássico de brasileiro.
          </p>
        </div>
      </div>
    </div>
  );
}
