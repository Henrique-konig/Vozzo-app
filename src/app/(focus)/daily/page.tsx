import Link from "next/link";
import { X } from "lucide-react";
import { LessonPlayer } from "@/components/lesson/player";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/server/services/user";

const SIZES = [5, 10, 15] as const;

export default async function DailyPage({ searchParams }: { searchParams: Promise<{ min?: string }> }) {
  const { min } = await searchParams;
  const v = await getViewer();
  const minutes = SIZES.find((s) => String(s) === min);
  if (minutes) return <LessonPlayer start={{ kind: "daily", minutes }} accent={v.user.accent} soundOn={v.user.soundOn} />;

  return (
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5">
      <Link href="/learn" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar">
        <X className="size-6" />
      </Link>
      <h1 className="text-3xl font-bold">Quanto tempo você tem hoje?</h1>
      <p className="text-muted">A lição mistura ~60% de revisão (o que você está esquecendo) e ~40% de conteúdo novo.</p>
      <div className="grid gap-3">
        {SIZES.map((s) => (
          <Link key={s} href={`/daily?min=${s}`} className={buttonVariants({ variant: s === 10 ? "primary" : "outline", size: "lg" })}>
            {s} minutos
          </Link>
        ))}
      </div>
    </div>
  );
}
