"use client";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shares the result card image (Web Share API with file), or downloads it. */
export function ShareButton({ url }: { url: string }) {
  return (
    <Button
      size="lg"
      onClick={async () => {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], "vozzo-resultado.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Meu resultado no Vozzo" }).catch(() => null);
        else Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name }).click();
      }}
    >
      <Share2 className="size-5" /> Compartilhar card
    </Button>
  );
}
