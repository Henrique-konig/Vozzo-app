import { Check, WifiOff, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Retry } from "./retry";

export const metadata = { title: "Sem conexão" };

const WORKS = ["Os áudios que você já ouviu ficam guardados no aparelho", "Uma lição interrompida envia a resposta quando a rede volta"];
const NEEDS = ["Abrir lições novas e corrigir respostas", "Somar XP e manter a sequência"];

export default function Offline() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="grid w-full max-w-sm justify-items-center gap-6 text-center">
        <Logo />
        <span className="grid size-24 place-items-center rounded-full bg-surface-2">
          <WifiOff className="size-12 text-muted" aria-hidden />
        </span>
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Você está offline</h1>
          <p className="text-muted">A correção acontece no servidor, então as lições precisam de internet. A sequência conta o dia em que você estuda: voltando ainda hoje, nada se perde.</p>
        </div>
        <Retry />
        <div className="grid w-full gap-3 rounded-3xl border border-border bg-surface p-5 text-left text-sm shadow-card">
          <ul className="grid gap-2">
            {WORKS.map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="size-4 shrink-0 translate-y-0.5 text-success" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Precisa de internet</p>
          <ul className="grid gap-2">
            {NEEDS.map((t) => (
              <li key={t} className="flex gap-2 text-muted">
                <X className="size-4 shrink-0 translate-y-0.5" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
