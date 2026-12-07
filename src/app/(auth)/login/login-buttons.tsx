"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const LABEL = { google: "Continuar com Google", github: "Continuar com GitHub" } as const;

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
            await authClient.signIn.social({ provider: p, callbackURL: "/learn" });
          }}
        >
          {pending === p ? "Abrindo…" : LABEL[p]}
        </Button>
      ))}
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
