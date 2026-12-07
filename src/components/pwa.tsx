"use client";
import { SerwistProvider } from "@serwist/turbopack/react";
import "@/lib/install-prompt"; // starts listening for beforeinstallprompt on first load

// reloadOnOnline off: a reload would wipe an ongoing lesson; Next (experimental.useOffline) replays pending actions instead.
export function Pwa({ children }: { children: React.ReactNode }) {
  return (
    <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"} reloadOnOnline={false}>
      {children}
    </SerwistProvider>
  );
}
