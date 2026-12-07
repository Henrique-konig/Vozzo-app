import type { Metadata } from "next";
import { DEFAULT_COURSE } from "@/server/content";
import { memoryMap } from "@/server/services/review";
import { getViewer } from "@/server/services/user";
import { MemoryMap } from "./memory-map";

export const metadata: Metadata = { title: "Mapa da memória" };

export default async function MemoryPage() {
  const v = await getViewer();
  const mem = await memoryMap(v.user.id, DEFAULT_COURSE);
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <h1 className="text-3xl font-bold">Mapa da memória</h1>
        <p className="mt-1 text-muted">Cada ponto é uma palavra. Quanto mais forte o brilho, melhor você lembra dela hoje. Pontos apagando = você está esquecendo.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {Object.entries(mem.byLevel).map(([level, s]) => (
          <span key={level} className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold">
            {level}: {s.mastered}/{s.total} dominadas
          </span>
        ))}
        {mem.forgettingTomorrow > 0 && <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">amanhã: {mem.forgettingTomorrow} começam a enfraquecer</span>}
      </div>
      <MemoryMap items={mem.items.map((i) => ({ ...i, due: i.due.toISOString() }))} />
    </div>
  );
}
