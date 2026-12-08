"use client";
import { useSyncExternalStore } from "react";
import { Check, Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { promptInstall, useInstallState } from "@/lib/install-prompt";

function IosSteps() {
  const icon = "mx-0.5 inline size-4 align-[-3px] text-brand";
  return (
    <ol className="grid gap-1 text-sm text-muted">
      <li>
        <span className="font-bold text-fg">1.</span> No Safari, toque em <Share className={icon} aria-label="Compartilhar" />
      </li>
      <li>
        <span className="font-bold text-fg">2.</span> Escolha <SquarePlus className={icon} aria-hidden /> <strong className="text-fg">Adicionar à Tela de Início</strong>
      </li>
    </ol>
  );
}

/** Settings card: always explains how to install on the current browser. */
export function InstallCard() {
  const state = useInstallState();
  return (
    <Card className="grid gap-3">
      <h2 className="text-lg font-bold">App no celular</h2>
      {state === "installed" && (
        <p className="flex items-center gap-2 text-sm font-semibold text-success">
          <Check className="size-4" /> O Vozzo já está instalado neste aparelho.
        </p>
      )}
      {state === "prompt" && (
        <>
          <p className="text-sm text-muted">Instale o Vozzo: ele abre em tela cheia, com ícone próprio e atalhos para a lição diária e a revisão.</p>
          <Button onClick={() => void promptInstall()}>
            <Download className="size-4" /> Instalar app
          </Button>
        </>
      )}
      {state === "ios" && (
        <>
          <p className="text-sm text-muted">No iPhone e no iPad, o app é instalado pelo Safari:</p>
          <IosSteps />
        </>
      )}
      {state === "manual" && (
        <p className="text-sm text-muted">
          Abra o Vozzo no Chrome ou no Edge e use o menu (⋮) → <strong className="text-fg">Instalar app</strong>. O Firefox no computador não instala apps da web.
        </p>
      )}
    </Card>
  );
}

const DISMISS_KEY = "vozzo:install-dismissed";
const dismissListeners = new Set<() => void>();
const subscribeDismiss = (l: () => void) => (dismissListeners.add(l), () => dismissListeners.delete(l));

/** Home banner: only when installing is one tap away (or on iOS), and hidden for good once dismissed. */
export function InstallBanner() {
  const state = useInstallState();
  const dismissed = useSyncExternalStore(subscribeDismiss, () => localStorage.getItem(DISMISS_KEY) === "1", () => true);
  if (dismissed || (state !== "prompt" && state !== "ios")) return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    dismissListeners.forEach((l) => l());
  }

  return (
    <div className="relative mb-8 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-surface p-5 pr-12 shadow-card md:p-6 md:pr-14">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Download className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-extrabold">Instale o Vozzo</p>
        {state === "prompt" ? <p className="text-sm text-muted">Tela cheia, ícone próprio e abre mais rápido.</p> : <IosSteps />}
      </div>
      {state === "prompt" && (
        <Button size="sm" onClick={() => void promptInstall()}>
          Instalar
        </Button>
      )}
      <button type="button" onClick={dismiss} aria-label="Dispensar" className="absolute right-3 top-3 rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-fg">
        <X className="size-4" />
      </button>
    </div>
  );
}
