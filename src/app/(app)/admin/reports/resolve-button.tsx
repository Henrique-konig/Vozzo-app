"use client";
import { useTransition } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveReportAction } from "@/server/actions/reports";

export function ResolveButton({ exerciseId }: { exerciseId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => void (await resolveReportAction(exerciseId)))}>
      <Check className="size-4" aria-hidden /> {pending ? "…" : "Resolvido"}
    </Button>
  );
}
