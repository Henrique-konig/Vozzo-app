"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const LABEL = { google: "Continuar com Google", github: "Continuar com GitHub" } as const;

/** Brand marks drawn inline (no icon dependency). */
const MARK = {
  google: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z" />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  ),
} as const;

export function LoginButtons({ providers, e2e }: { providers: ("google" | "github")[]; e2e: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-6 grid gap-3">
      {providers.map((p) => (
        <Button
          key={p}
          variant="outline"
          size="lg"
          disabled={!!pending}
          onClick={async () => {
            setPending(p);
            setError(null);
            try {
              const r = await authClient.signIn.social({ provider: p, callbackURL: "/learn" });
              if (r?.error) throw new Error(r.error.message);
            } catch {
              setError("Não deu para abrir o login. Verifique a internet e tente de novo.");
              setPending(null);
            }
          }}
        >
          {MARK[p]}
          {pending === p ? "Abrindo…" : LABEL[p]}
        </Button>
      ))}
      {error && !e2e && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {e2e && (
        <form
          className="grid gap-2 border-t border-border pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const email = String(f.get("email"));
            const password = "e2e-password-123";
            setPending("e2e");
            const r = await authClient.signIn.email({ email, password });
            if (r.error) {
              const s = await authClient.signUp.email({ email, password, name: email.split("@")[0] });
              if (s.error) {
                setError(s.error.message ?? "erro");
                setPending(null);
                return;
              }
            }
            router.push("/learn");
          }}
        >
          <Input name="email" type="email" placeholder="e2e@teste.dev" aria-label="E-mail de teste" required />
          <Button type="submit" disabled={!!pending}>
            Entrar (teste)
          </Button>
          {error && <p className="text-sm text-danger">{error}</p>}
        </form>
      )}
    </div>
  );
}
