"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { switchCourseAction } from "@/server/actions/settings";

export function CourseButton({ courseId, name, active, started }: { courseId: string; name: string; active: boolean; started: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (active) return <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand">Estudando</span>;
  return (
    <div className="grid justify-items-end gap-1">
      <Button
        disabled={pending}
        aria-label={`Estudar ${name.toLowerCase()}`}
        onClick={() =>
          start(async () => {
            const r = await switchCourseAction(courseId);
            if (!r.ok) return setError(r.error);
            router.push("/learn");
          })
        }
      >
        {pending ? "Abrindo…" : started ? "Continuar" : "Começar"}
      </Button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
