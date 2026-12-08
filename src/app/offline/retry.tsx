"use client";
import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Reloads by itself when the connection returns; manual retry otherwise. */
export function Retry() {
  const [trying, setTrying] = useState(false);
  useEffect(() => {
    const back = () => location.reload();
    addEventListener("online", back);
    return () => removeEventListener("online", back);
  }, []);
  return (
    <div className="grid justify-items-center gap-2">
      <Button
        size="lg"
        disabled={trying}
        onClick={() => {
          setTrying(true);
          location.reload();
        }}
      >
        <RotateCw className={trying ? "size-5 animate-spin" : "size-5"} aria-hidden /> Tentar de novo
      </Button>
      <p className="text-xs text-muted" role="status">
        A página recarrega sozinha quando a internet voltar.
      </p>
    </div>
  );
}
