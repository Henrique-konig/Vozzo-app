"use client";
import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import Link from "next/link";
import { Oops } from "@/components/oops";
import { Button, buttonVariants } from "@/components/ui/button";

/** Body of every error.tsx: retry re-fetches the segment; the digest matches the server log. */
export function ErrorScreen({ error, retry, full }: { error: unknown; retry: () => void; full?: boolean }) {
  useEffect(() => console.error(error), [error]);
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <Oops code="Ops" title="Algo deu errado" text="Foi um erro nosso, não seu. Tente de novo; se continuar, volte daqui a pouco." full={full}>
      <Button size="lg" onClick={retry}>
        <RotateCw className="size-5" aria-hidden /> Tentar de novo
      </Button>
      <Link href="/learn" className={buttonVariants({ variant: "ghost", size: "lg" })}>
        Ir para a trilha
      </Link>
      {digest && <p className="w-full text-xs text-muted">Código do erro: <code>{digest}</code></p>}
    </Oops>
  );
}
