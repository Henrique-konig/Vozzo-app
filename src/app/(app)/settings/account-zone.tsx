"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { deleteAccountAction, exportDataAction } from "@/server/actions/settings";

export function AccountZone({ username }: { username: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-bold">Conta e privacidade (LGPD)</h2>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await exportDataAction();
              if (!r.ok) return setError(r.error);
              const url = URL.createObjectURL(new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" }));
              Object.assign(document.createElement("a"), { href: url, download: `vozzo-${username}.json` }).click();
              URL.revokeObjectURL(url);
            })
          }
        >
          Exportar meus dados
        </Button>
        <Button variant="outline" onClick={async () => { await authClient.signOut(); router.push("/"); }}>
          Sair
        </Button>
      </div>
      <details className="rounded-xl border-2 border-danger/40 p-4">
        <summary className="cursor-pointer font-semibold text-danger">Excluir conta</summary>
        <p className="mt-2 text-sm text-muted">Apaga permanentemente seu progresso, sequência, cartões de memória e perfil. Não dá para desfazer.</p>
        <label className="mt-3 grid gap-1 text-sm">
          Digite <b>{username}</b> para confirmar
          <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <Button
          variant="danger"
          className="mt-3"
          disabled={confirm !== username || pending}
          onClick={() => start(async () => { const r = await deleteAccountAction(confirm); if (r && !r.ok) setError(r.error); })}
        >
          Excluir permanentemente
        </Button>
      </details>
      {error && <p className="text-danger">{error}</p>}
    </Card>
  );
}
