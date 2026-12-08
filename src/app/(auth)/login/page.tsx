import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { Brain, CalendarCheck, HeartOff, ShieldCheck } from "lucide-react";
import { e2eAuth, enabledProviders, getSession } from "@/server/auth";
import { LoginButtons } from "./login-buttons";

export const metadata: Metadata = { title: "Entrar" };

const POINTS = [
  { icon: HeartOff, text: "Errar não bloqueia: sem vidas, sem corações." },
  { icon: Brain, text: "Revisão no momento em que você ia esquecer." },
  { icon: CalendarCheck, text: "Prova semanal que mostra seu nível real." },
];

export default async function LoginPage() {
  if (await getSession()) redirect("/learn");
  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand to-[color-mix(in_oklch,var(--brand),var(--fire-2)_45%)] p-12 text-white md:grid md:content-center">
        <span aria-hidden className="absolute -right-16 -top-16 size-72 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-20 -left-10 size-64 rounded-full bg-white/10" />
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight">Um pouco por dia, sem pressão.</h2>
          <ul className="mt-8 grid gap-5">
            {POINTS.map((x) => (
              <li key={x.text} className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/20">
                  <x.icon className="size-5" aria-hidden />
                </span>
                <span className="pt-2 font-semibold">{x.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="grid place-items-center px-5 py-10">
        <div className="w-full max-w-sm text-center">
          <Link href="/" aria-label="Início">
            <Logo className="justify-center" />
          </Link>
          <h1 className="mt-8 text-3xl font-bold">Bora começar?</h1>
          <p className="mt-2 text-muted">Entre para salvar seu progresso, sua sequência e sua memória. Se é a primeira vez, a conta é criada na hora.</p>
          <LoginButtons providers={enabledProviders} e2e={e2eAuth} />
          {!enabledProviders.length && !e2eAuth && (
            <p className="mt-4 text-sm text-danger">Nenhum login configurado. Defina GOOGLE_CLIENT_ID/GITHUB_CLIENT_ID no ambiente.</p>
          )}
          <p className="mt-8 inline-flex items-start gap-2 text-left text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            Ao entrar você concorda em usar o Vozzo para estudo pessoal. Seus dados podem ser exportados ou apagados a qualquer momento.
          </p>
        </div>
      </div>
    </main>
  );
}
