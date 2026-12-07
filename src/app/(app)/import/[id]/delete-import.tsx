"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteImportAction } from "@/server/actions/practice";

export function DeleteImport({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Apagar texto"
      disabled={pending}
      onClick={() => {
        if (!confirm("Apagar este texto?")) return;
        start(async () => {
          const r = await deleteImportAction(id);
          if (r.ok) router.push("/import");
        });
      }}
    >
      <Trash2 className="size-5" />
    </Button>
  );
}
