"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Download, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { deleteAccountAction, exportDataAction } from "@/server/actions/settings";

export function AccountZone({ username }: { username: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section className="grid gap-5 rounded-3xl border border-border bg-surface p-6 shadow-card md:p-8">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-content-center rounded-2xl bg-brand-soft text-brand">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-bold">Conta e privacidade</h2>
          <p className="text-sm text-muted">Seus dados são seus (LGPD): baixe tudo ou apague a conta quando quiser.</p>
        </div>
      </div>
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
          <Download className="size-4" aria-hidden /> Exportar meus dados
        </Button>
        <Button variant="outline" onClick={async () => { await authClient.signOut(); router.push("/"); }}>
          <LogOut className="size-4" aria-hidden /> Sair
        </Button>
      </div>
      <details className="rounded-2xl border-2 border-danger/40 p-4">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-danger">
          <Trash2 className="size-4" aria-hidden /> Excluir conta
        </summary>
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
      {error && <p role="alert" className="text-danger">{error}</p>}
    </section>
  );
}
