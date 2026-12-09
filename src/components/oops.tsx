import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shared look for the 404 and error screens. `full` centers on the whole screen (outside the app shell). */
export function Oops({ code, title, text, full, children }: { code: string; title: string; text: string; full?: boolean; children?: React.ReactNode }) {
  const Tag = full ? "main" : "div";
  return (
    <Tag className={cn("grid place-items-center px-5 py-12 text-center", full ? "min-h-dvh" : "min-h-[60dvh]")}>
      <div className="grid max-w-md justify-items-center gap-5">
        {full && (
          <Link href="/" aria-label="Vozzo — início">
            <Logo />
          </Link>
        )}
        <p aria-hidden className="bg-gradient-to-br from-brand to-fire-2 bg-clip-text font-display text-8xl font-extrabold text-transparent md:text-9xl">
          {code}
        </p>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted">{text}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {children ?? (
            <>
              <Link href="/learn" className={buttonVariants({ size: "lg" })}>
                Ir para a trilha
              </Link>
              <Link href="/" className={buttonVariants({ variant: "ghost", size: "lg" })}>
                Página inicial
              </Link>
            </>
          )}
        </div>
      </div>
    </Tag>
  );
}

export const NOT_FOUND = { code: "404", title: "Página não encontrada", text: "O link pode estar errado ou a página mudou de lugar. Seu progresso está salvo." };
