import Link from "next/link";
import { CheckCircle2, X } from "lucide-react";
import { LessonPlayer } from "@/components/lesson/player";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { daysBetween, localDate } from "@/server/domain/dates";
import { dueCount, nextReviewAt, weekMistakesCount } from "@/server/services/review";
import { getViewer } from "@/server/services/user";

/** Review session: only due cards (SRS). Also the installed app's "Revisão" shortcut, so it needs an empty state. */
export default async function PracticePage({ searchParams }: { searchParams: Promise<{ erros?: string }> }) {
  const v = await getViewer();
  // "Treinar erros da semana" from /review: missed or swapped words, due or not.
  if ((await searchParams).erros === "1" && (await weekMistakesCount(v.user.id, v.courseId)) > 0)
    return <LessonPlayer start={{ kind: "review", mistakes: true }} accent={v.accent} backTo="/review" />;
  if ((await dueCount(v.user.id, v.courseId)) > 0)
    return <LessonPlayer start={{ kind: "review" }} accent={v.accent} backTo="/review" />;

  const next = await nextReviewAt(v.user.id, v.courseId);
  const tz = v.user.timezone;
  const days = next ? daysBetween(localDate(new Date(), tz), localDate(next, tz)) : null;
  const when =
    next === null
      ? "As palavras das suas lições aparecem aqui quando chegar a hora de revisar."
      : days === 0
        ? `A próxima palavra vence hoje às ${next.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: tz })}.`
        : `A próxima revisão é ${days === 1 ? "amanhã" : `em ${days} dias`}.`;

  return (
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5 py-8 text-center">
      <Link href="/review" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "-ml-2 justify-self-start")} aria-label="Voltar">
        <X className="size-6" />
      </Link>
      <span className="grid size-20 place-items-center justify-self-center rounded-3xl bg-success-soft text-success">
        <CheckCircle2 className="size-10" aria-hidden />
      </span>
      <div className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Tudo revisado</h1>
        <p className="text-muted">Nada vencido agora. Revisar antes da hora rende menos para a memória. {when}</p>
      </div>
      <div className="grid gap-3">
        <Link href="/daily" className={buttonVariants({ size: "lg" })}>
          Fazer a lição do dia
        </Link>
        <Link href="/review" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          Ver minha revisão
        </Link>
      </div>
    </div>
  );
}
