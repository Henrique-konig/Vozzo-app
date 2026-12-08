"use client";
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { savePushSubscriptionAction, removePushSubscriptionAction } from "@/server/actions/push";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<"unsupported" | "off" | "on" | "denied" | "loading">("loading");
  const isIos = typeof navigator !== "undefined" && /iphone|ipad/i.test(navigator.userAgent);

  useEffect(() => {
    (async () => {
      if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
    })();
  }, [publicKey]);

  async function enable() {
    setState("loading");
    try {
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/serwist/sw.js", { scope: "/" }));
      await navigator.serviceWorker.ready;
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey!) });
      const json = sub.toJSON();
      await savePushSubscriptionAction({ endpoint: sub.endpoint, p256dh: json.keys!.p256dh, auth: json.keys!.auth });
      setState("on");
    } catch {
      setState("off");
    }
  }

  async function disable() {
    setState("loading");
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscriptionAction(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
  }

  return (
    <div className="grid gap-3 rounded-2xl bg-surface-2 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">Notificações neste aparelho</span>
        <span className={state === "on" ? "rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success" : "rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-muted"}>
          {state === "on" ? "Ativas" : state === "loading" ? "…" : "Desligadas"}
        </span>
      </div>
      {state === "unsupported" && <p className="text-sm text-muted">{isIos ? "No iPhone, lembretes só funcionam com o Vozzo instalado na tela de início (Compartilhar → Adicionar à Tela de Início)." : "Este navegador não suporta notificações push."}</p>}
      {state === "denied" && <p className="text-sm text-muted">Notificações bloqueadas no navegador. Libere nas configurações do site.</p>}
      {(state === "off" || state === "on" || state === "loading") && (
        <Button type="button" variant={state === "on" ? "outline" : "primary"} disabled={state === "loading"} onClick={state === "on" ? disable : enable}>
          {state === "on" ? <BellOff className="size-4" /> : <Bell className="size-4" />}
          {state === "on" ? "Desativar lembretes" : "Ativar lembretes de sequência"}
        </Button>
      )}
    </div>
  );
}
