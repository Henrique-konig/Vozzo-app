import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui/card";
import { e2eAuth, enabledProviders, getSession } from "@/server/auth";
import { LoginButtons } from "./login-buttons";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSession()) redirect("/learn");
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <Card className="w-full max-w-sm p-8 text-center">
        <Link href="/" aria-label="Início">
          <Logo className="justify-center" />
        </Link>
        <h1 className="mt-6 text-2xl font-bold">Bora começar?</h1>
        <p className="mt-2 text-muted">Entre para salvar seu progresso, sua sequência e sua memória.</p>
        <LoginButtons providers={enabledProviders} e2e={e2eAuth} />
        {!enabledProviders.length && !e2eAuth && (
          <p className="mt-4 text-sm text-danger">Nenhum login configurado. Defina GOOGLE_CLIENT_ID/GITHUB_CLIENT_ID no ambiente.</p>
        )}
        <p className="mt-6 text-xs text-muted">Ao entrar você concorda em usar o Vozzo para estudo pessoal. Seus dados podem ser exportados ou apagados a qualquer momento.</p>
      </Card>
    </main>
  );
}
