import { WifiOff } from "lucide-react";
import { Logo } from "@/components/logo";

export const metadata = { title: "Sem conexão" };

export default function Offline() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div className="grid justify-items-center gap-4">
        <Logo />
        <WifiOff className="size-16 text-muted" aria-hidden />
        <h1 className="text-3xl font-bold">Você está offline</h1>
        <p className="max-w-sm text-muted">Sem problema: sua sequência não se perde por ficar sem internet um pouco. Assim que a conexão voltar, é só continuar.</p>
      </div>
    </main>
  );
}
