import Link from "next/link";
import { Brain, CalendarCheck, Flame, HeartOff, Languages, NotebookPen } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { COURSES, COURSE_IDS } from "@/lib/courses";

const features = [
  { icon: HeartOff, title: "Errar não bloqueia", text: "Sem vidas, sem energia, sem corações. Errou? Aprende e segue. Nenhuma mecânica pune você para vender assinatura." },
  { icon: Languages, title: "Feito para brasileiros", text: "Cada regra mostra como difere do português e o erro típico de quem fala PT — \"I have 20 years\" nunca mais." },
  { icon: Brain, title: "Veja sua memória", text: "Um mapa mostra a força de cada palavra e quais você vai começar a esquecer amanhã. Revisão no momento certo (FSRS)." },
  { icon: CalendarCheck, title: "Prova semanal com nível CEFR", text: "Toda semana uma prova curta mede seu progresso real por habilidade e recalibra seu nível de A1 a C2." },
  { icon: Flame, title: "Hábito de verdade", text: "Lição diária de 5 a 15 minutos montada para você, sequência de dias, metas e lembretes." },
  { icon: NotebookPen, title: "Do seu jeito", text: "Trilhas por profissão: elétrica, TI, saúde, beleza, vendas, motorista e mais. O vocabulário certo para o seu trabalho." },
];

export default function Landing() {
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
              Começar agora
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

      <section id="como-funciona" className="grid gap-5 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border border-border bg-surface p-6 shadow-card">
            <f.icon className="mb-4 size-8 text-brand" aria-hidden />
            <h2 className="text-xl font-bold">{f.title}</h2>
            <p className="mt-2 text-muted">{f.text}</p>
          </div>
        ))}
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
